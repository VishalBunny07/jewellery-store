import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { rm } from "node:fs/promises";
import path from "node:path";

async function authorizeAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  return user;
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getCategoryId(params: RouteContext["params"]) {
  const { id } = await params;
  const categoryId = Number(id);

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return null;
  }

  return categoryId;
}

// GET: Fetch category details
export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const user = await authorizeAdmin();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const id = await getCategoryId(params);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid category ID" },
        { status: 400 }
      );
    }

    const result = await db.query(
      `SELECT
         c.id,
         c.name,
         c.slug,
         c.description,
         c.image,
         c."bannerImage",
         c."parentId",
         c."isActive",
         c."sortOrder",
         c."createdAt",
         c."updatedAt",
         p.name AS "parentName"
       FROM "Category" c
       LEFT JOIN "Category" p ON p.id = c."parentId"
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      category: result.rows[0],
    });
  } catch (error) {
    console.error("GET Category API Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch category" },
      { status: 500 }
    );
  }
}

// PUT: Update category
export async function PUT(
  request: NextRequest,
  { params }: RouteContext
) {
  const client = await db.connect();

  try {
    const user = await authorizeAdmin();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const id = await getCategoryId(params);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid category ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim() || null
        : null;

    const image =
      typeof body.image === "string"
        ? body.image.trim() || null
        : null;

    const bannerImage =
      typeof body.bannerImage === "string"
        ? body.bannerImage.trim() || null
        : null;

    const isActive =
      typeof body.isActive === "boolean" ? body.isActive : true;

    const sortOrder =
      body.sortOrder === undefined ? 0 : Number(body.sortOrder);

    let parentId: number | null = null;

    if (
      body.parentId !== undefined &&
      body.parentId !== null &&
      body.parentId !== ""
    ) {
      parentId = Number(body.parentId);

      if (!Number.isInteger(parentId) || parentId <= 0) {
        return NextResponse.json(
          { success: false, message: "Invalid parent category ID" },
          { status: 400 }
        );
      }
    }

    if (!name) {
      return NextResponse.json(
        { success: false, message: "Category name is required" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Sort order must be a non-negative integer",
        },
        { status: 400 }
      );
    }

    // Generate slug from name
    const slug =
      typeof body.slug === "string" && body.slug.trim()
        ? body.slug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
        : name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

    if (!slug) {
      return NextResponse.json(
        { success: false, message: "Invalid category slug" },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    // Check whether category exists
    const categoryResult = await client.query(
      `SELECT id FROM "Category" WHERE id = $1`,
      [id]
    );

    if (categoryResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    // Check slug uniqueness
    const slugResult = await client.query(
      `SELECT id FROM "Category" WHERE slug = $1 AND id <> $2`,
      [slug, id]
    );

    if (slugResult.rows.length > 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "This slug is already in use" },
        { status: 409 }
      );
    }

    // Validate parent category and prevent circular hierarchy
    if (parentId !== null) {
      if (parentId === id) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            success: false,
            message: "A category cannot be its own parent",
          },
          { status: 400 }
        );
      }

      const parentResult = await client.query(
        `SELECT id FROM "Category" WHERE id = $1`,
        [parentId]
      );

      if (parentResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { success: false, message: "Parent category not found" },
          { status: 404 }
        );
      }

      const descendantsResult = await client.query(
        `WITH RECURSIVE descendants AS (
           SELECT id
           FROM "Category"
           WHERE "parentId" = $1

           UNION ALL

           SELECT c.id
           FROM "Category" c
           INNER JOIN descendants d ON c."parentId" = d.id
         )
         SELECT id FROM descendants WHERE id = $2`,
        [id, parentId]
      );

      if (descendantsResult.rows.length > 0) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            success: false,
            message: "A category cannot be assigned to its own descendant",
          },
          { status: 400 }
        );
      }
    }

    const updateResult = await client.query(
      `UPDATE "Category"
       SET
         name = $1,
         slug = $2,
         description = $3,
         image = $4,
         "bannerImage" = $5,
         "parentId" = $6,
         "isActive" = $7,
         "sortOrder" = $8,
         "updatedAt" = CURRENT_TIMESTAMP
       WHERE id = $9
       RETURNING *`,
      [
        name,
        slug,
        description,
        image,
        bannerImage,
        parentId,
        isActive,
        sortOrder,
        id,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Category updated successfully",
      category: updateResult.rows[0],
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Transaction may already be committed or rolled back
    }

    console.error("PUT Category API Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update category" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

// DELETE: Delete category and its folder only when it has no products or subcategories
export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext
) {
  const client = await db.connect();

  try {
    const user = await authorizeAdmin();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const id = await getCategoryId(params);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid category ID" },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    // Fetch category ID and slug
    const categoryResult = await client.query(
      `SELECT id, slug FROM "Category" WHERE id = $1 FOR UPDATE`,
      [id]
    );

    if (categoryResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { success: false, message: "Category not found" },
        { status: 404 }
      );
    }

    const categorySlug = categoryResult.rows[0].slug;

    // Check whether category contains products
    const productsResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM "Product"
       WHERE "categoryId" = $1`,
      [id]
    );

    // Check whether category contains subcategories
    const childrenResult = await client.query(
      `SELECT COUNT(*)::int AS count
       FROM "Category"
       WHERE "parentId" = $1`,
      [id]
    );

    const productCount = productsResult.rows[0].count;
    const childrenCount = childrenResult.rows[0].count;

    if (productCount > 0 || childrenCount > 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          success: false,
          message:
            "Cannot delete category because it contains products or subcategories",
          productCount,
          childrenCount,
        },
        { status: 409 }
      );
    }

    // Delete category from database
    await client.query(
      `DELETE FROM "Category" WHERE id = $1`,
      [id]
    );

    await client.query("COMMIT");

    // Delete only this category's image folder
    let folderDeleted = false;

    try {
      const categoriesDirectory = path.resolve(
        process.cwd(),
        "public",
        "uploads",
        "categories"
      );

      // Validate slug before using it as a filesystem path
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(categorySlug)) {
        throw new Error("Invalid category slug for folder deletion");
      }

      const categoryFolderPath = path.resolve(
        categoriesDirectory,
        categorySlug
      );

      // Ensure folder is inside the categories directory
      if (
        !categoryFolderPath.startsWith(
          categoriesDirectory + path.sep
        )
      ) {
        throw new Error("Invalid category folder path");
      }

      await rm(categoryFolderPath, {
        recursive: true,
        force: true,
      });

      folderDeleted = true;
    } catch (folderError) {
      console.error(
        "Category folder deletion error:",
        folderError
      );
    }

    return NextResponse.json({
      success: true,
      message: folderDeleted
        ? "Category and its image folder deleted successfully"
        : "Category deleted successfully, but its image folder could not be deleted",
      folderDeleted,
    });
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Transaction may already be committed or rolled back
    }

    console.error("DELETE Category API Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete category" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}