import { NextResponse, connection } from "next/server";
import type { PoolClient } from "pg";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

// export const runtime = "nodejs";

/**
 * Convert a string into a URL-friendly slug.
 */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Validate uploaded image.
 */
function validateImage(file: File | null): boolean {
  if (!file) return true;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  const maxSize = 5 * 1024 * 1024; // 5 MB

  return allowedTypes.includes(file.type) && file.size <= maxSize;
}

/**
 * Save category image or banner.
 *
 * Files are stored inside:
 * public/uploads/categories/{slug}/
 *
 * The filesystem root is explicitly scoped to the categories
 * upload directory to avoid broad dynamic filesystem tracing.
 */
async function saveImage(
  file: File | null,
  slug: string
): Promise<string | null> {
  if (!file || file.size === 0) {
    return null;
  }

  const extension = path.extname(file.name).toLowerCase();

  const filename = `${randomUUID()}${extension}`;

  const categoriesDirectory = path.join(
    process.cwd(),
    "public",
    "uploads",
    "categories"
  );

  const categoryFolderPath = path.join(categoriesDirectory, slug);

  const filePath = path.join(/*turbopackIgnore: true*/ categoryFolderPath, filename);

  await mkdir(categoryFolderPath, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(filePath, buffer);

  return `/uploads/categories/${slug}/${filename}`;
}

/**
 * GET: Fetch all categories.
 */
export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden. Admin access is required." },
        { status: 403 }
      );
    }

    const result = await db.query(`
      SELECT
        c."id",
        c."name",
        c."slug",
        c."description",
        c."image",
        c."bannerImage",
        c."parentId",
        c."isActive",
        c."sortOrder",
        c."createdAt",
        c."updatedAt",
        p."name" AS "parentName",
        (
          SELECT COUNT(*)
          FROM "Product" pr
          WHERE pr."categoryId" = c."id"
        ) AS "productCount",
        (
          SELECT COUNT(*)
          FROM "Category" ch
          WHERE ch."parentId" = c."id"
        ) AS "childrenCount"
      FROM "Category" c
      LEFT JOIN "Category" p
        ON p."id" = c."parentId"
      ORDER BY
        c."sortOrder" ASC,
        c."name" ASC
    `);

    return NextResponse.json({
      categories: result.rows,
    });
  } catch (error) {
    console.error("GET categories error:", error);

    return NextResponse.json(
      { message: "Failed to fetch categories." },
      { status: 500 }
    );
  }
}

/**
 * POST: Create a new category.
 */
export async function POST(request: Request) {
  await connection();

  let client: PoolClient | null = null;

  let folderCreated = false;
  let categoryFolderPath = "";

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized. Please log in." },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden. Admin access is required." },
        { status: 403 }
      );
    }

    const formData = await request.formData();

    const name = String(formData.get("name") ?? "").trim();

    const slugInput = String(formData.get("slug") ?? "").trim();

    const description = String(
      formData.get("description") ?? ""
    ).trim();

    const parentIdValue = formData.get("parentId");

    const isActiveValue = formData.get("isActive");

    const sortOrderValue = formData.get("sortOrder");

    const imageFile = formData.get("imageFile") as File | null;

    const bannerImageFile = formData.get(
      "bannerImageFile"
    ) as File | null;

    if (!name) {
      return NextResponse.json(
        { message: "Category name is required." },
        { status: 400 }
      );
    }

    let slug = slugify(slugInput || name);

    if (!slug) {
      return NextResponse.json(
        { message: "A valid category slug is required." },
        { status: 400 }
      );
    }

    if (!validateImage(imageFile)) {
      return NextResponse.json(
        {
          message:
            "Invalid category image. Please upload JPG, PNG, WEBP, or GIF up to 5 MB.",
        },
        { status: 400 }
      );
    }

    if (!validateImage(bannerImageFile)) {
      return NextResponse.json(
        {
          message:
            "Invalid banner image. Please upload JPG, PNG, WEBP, or GIF up to 5 MB.",
        },
        { status: 400 }
      );
    }

    let parentId: number | null = null;

    if (
      parentIdValue !== null &&
      String(parentIdValue).trim() !== ""
    ) {
      parentId = Number(parentIdValue);

      if (!Number.isInteger(parentId) || parentId <= 0) {
        return NextResponse.json(
          { message: "Invalid parent category." },
          { status: 400 }
        );
      }
    }

    let isActive = true;

    if (isActiveValue !== null) {
      if (isActiveValue === "true") {
        isActive = true;
      } else if (isActiveValue === "false") {
        isActive = false;
      } else {
        return NextResponse.json(
          { message: "Invalid isActive value." },
          { status: 400 }
        );
      }
    }

    let sortOrder = 0;

    if (
      sortOrderValue !== null &&
      String(sortOrderValue).trim() !== ""
    ) {
      sortOrder = Number(sortOrderValue);

      if (
        !Number.isInteger(sortOrder) ||
        sortOrder < 0
      ) {
        return NextResponse.json(
          { message: "Invalid sort order." },
          { status: 400 }
        );
      }
    }

    client = await db.connect();

    await client.query("BEGIN");

    /**
     * Validate parent category.
     */
    if (parentId !== null) {
      const parentResult = await client.query(
        `
        SELECT "id"
        FROM "Category"
        WHERE "id" = $1
        LIMIT 1
        `,
        [parentId]
      );

      if (parentResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { message: "Parent category does not exist." },
          { status: 400 }
        );
      }
    }

    /**
     * Ensure slug uniqueness.
     */
    const originalSlug = slug;

    let suffix = 1;

    while (true) {
      const existingCategory = await client.query(
        `
        SELECT "id"
        FROM "Category"
        WHERE "slug" = $1
        LIMIT 1
        `,
        [slug]
      );

      if (existingCategory.rows.length === 0) {
        break;
      }

      slug = `${originalSlug}-${suffix}`;

      suffix++;
    }

    /**
     * Create category upload folder.
     */
    const categoriesDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "categories"
    );

    categoryFolderPath = path.join(
      categoriesDirectory,
      slug
    );

    await mkdir(categoriesDirectory, { recursive: true });

    await mkdir(categoryFolderPath, { recursive: true });

    folderCreated = true;

    /**
     * Save category image and banner.
     */
    const image = await saveImage(imageFile, slug);

    const bannerImage = await saveImage(
      bannerImageFile,
      slug
    );

    /**
     * Insert category into database.
     */
    const insertResult = await client.query(
      `
      INSERT INTO "Category" (
        "name",
        "slug",
        "description",
        "image",
        "bannerImage",
        "parentId",
        "isActive",
        "sortOrder",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        NOW(),
        NOW()
      )
      RETURNING
        "id",
        "name",
        "slug",
        "description",
        "image",
        "bannerImage",
        "parentId",
        "isActive",
        "sortOrder",
        "createdAt",
        "updatedAt"
      `,
      [
        name,
        slug,
        description || null,
        image,
        bannerImage,
        parentId,
        isActive,
        sortOrder,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        message: "Category created successfully.",
        category: insertResult.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST categories error:", error);

    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error(
          "Category rollback error:",
          rollbackError
        );
      }
    }

    /**
     * Remove uploaded files if category creation fails.
     */
    if (folderCreated && categoryFolderPath) {
      try {
        await rm(categoryFolderPath, {
          recursive: true,
          force: true,
        });
      } catch (cleanupError) {
        console.error(
          "Category folder cleanup error:",
          cleanupError
        );
      }
    }

    const errorMessage =
      error instanceof Error ? error.message : "";

    if (
      errorMessage.includes("duplicate key") ||
      errorMessage.includes("unique constraint")
    ) {
      return NextResponse.json(
        { message: "Category slug already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Failed to create category." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}