import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

type CategoryPayload = {
  name?: string;
  slug?: string;
  description?: string;
  image?: string;
  bannerImage?: string;
  parentId?: string | number | null;
  isActive?: boolean | string;
  sortOrder?: string | number;
};

const MAX_FILE_SIZE = 30 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function authorizeAdmin() {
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

  return null;
}

function validateImage(file: File | null) {
  if (!file) {
    return null;
  }

  if (!ALLOWED_IMAGE_TYPES[file.type]) {
    return "Only JPG, PNG, and WebP images are allowed.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return "Each image must be smaller than 30 MB.";
  }

  return null;
}

async function saveImage(
  file: File | null,
  categoryFolderPath: string,
  slug: string
) {
  if (!file) {
    return null;
  }

  const extension = ALLOWED_IMAGE_TYPES[file.type];
  const filename = `${randomUUID()}${extension}`;

  const filePath = path.join(categoryFolderPath, filename);
  const buffer = Buffer.from(await file.arrayBuffer());

  await writeFile(filePath, buffer);

  return `/uploads/categories/${slug}/${filename}`;
}

// GET: Fetch all categories
export async function GET() {
  const authError = await authorizeAdmin();

  if (authError) {
    return authError;
  }

  try {
    const result = await db.query(
      `SELECT
        c."id",
        c."name",
        c."slug",
        c."description",
        c."image",
        c."bannerImage",
        c."parentId",
        p."name" AS "parentName",
        c."isActive",
        c."sortOrder",
        c."createdAt",
        c."updatedAt",
        (
          SELECT COUNT(*)::INT
          FROM "Product" pr
          WHERE pr."categoryId" = c."id"
        ) AS "productCount",
        (
          SELECT COUNT(*)::INT
          FROM "Category" ch
          WHERE ch."parentId" = c."id"
        ) AS "childrenCount"
      FROM "Category" c
      LEFT JOIN "Category" p
        ON p."id" = c."parentId"
      ORDER BY c."sortOrder" ASC, c."name" ASC, c."id" ASC`
    );

    return NextResponse.json({
      categories: result.rows,
    });
  } catch (error) {
    console.error("Categories fetch error:", error);

    return NextResponse.json(
      { message: "Failed to fetch categories." },
      { status: 500 }
    );
  }
}

// POST: Create a category and upload its images
export async function POST(request: Request) {
  const authError = await authorizeAdmin();

  if (authError) {
    return authError;
  }

  let client;
  let categoryFolderPath: string | null = null;
  let folderCreated = false;

  try {
    const formData = await request.formData();

    const body: CategoryPayload = {
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      description: String(formData.get("description") ?? ""),
      image: String(formData.get("image") ?? ""),
      bannerImage: String(formData.get("bannerImage") ?? ""),
      parentId: String(formData.get("parentId") ?? ""),
      isActive: String(formData.get("isActive") ?? "true"),
      sortOrder: String(formData.get("sortOrder") ?? "0"),
    };

    const imageEntry = formData.get("imageFile");
    const bannerImageEntry = formData.get("bannerImageFile");

    const imageFile =
      imageEntry instanceof File && imageEntry.size > 0
        ? imageEntry
        : null;

    const bannerImageFile =
      bannerImageEntry instanceof File && bannerImageEntry.size > 0
        ? bannerImageEntry
        : null;

    const name = body.name?.trim();

    if (!name) {
      return NextResponse.json(
        { message: "Category name is required." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(body.slug?.trim() || name);

    if (!baseSlug) {
      return NextResponse.json(
        { message: "Could not generate a valid category slug." },
        { status: 400 }
      );
    }

    const imageError = validateImage(imageFile);

    if (imageError) {
      return NextResponse.json(
        { message: `Category image: ${imageError}` },
        { status: 400 }
      );
    }

    const bannerImageError = validateImage(bannerImageFile);

    if (bannerImageError) {
      return NextResponse.json(
        { message: `Banner image: ${bannerImageError}` },
        { status: 400 }
      );
    }

    const parentId =
      body.parentId === undefined ||
      body.parentId === null ||
      body.parentId === ""
        ? null
        : Number(body.parentId);

    if (
      parentId !== null &&
      (!Number.isInteger(parentId) || parentId <= 0)
    ) {
      return NextResponse.json(
        { message: "Invalid parent category." },
        { status: 400 }
      );
    }

    const sortOrder = Number(body.sortOrder ?? 0);

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      return NextResponse.json(
        { message: "Sort order must be a non-negative whole number." },
        { status: 400 }
      );
    }

    const isActive =
      body.isActive === true || body.isActive === "true";

    client = await db.connect();
    await client.query("BEGIN");

    // Validate parent category
    if (parentId !== null) {
      const parentResult = await client.query(
        `SELECT "id"
         FROM "Category"
         WHERE "id" = $1
         LIMIT 1`,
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

    // Generate a unique slug
    let slug = baseSlug;
    let suffix = 1;

    while (true) {
      const slugResult = await client.query(
        `SELECT "id"
         FROM "Category"
         WHERE "slug" = $1
         LIMIT 1`,
        [slug]
      );

      if (slugResult.rows.length === 0) {
        break;
      }

      slug = `${baseSlug}-${suffix}`;
      suffix++;
    }

    // Create category image folder
    const categoriesDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "categories"
    );

    categoryFolderPath = path.join(categoriesDirectory, slug);

    await mkdir(categoriesDirectory, { recursive: true });
    await mkdir(categoryFolderPath);

    folderCreated = true;

    // Save uploaded files
    const imageUrl = imageFile
      ? await saveImage(imageFile, categoryFolderPath, slug)
      : body.image?.trim() || null;

    const bannerImageUrl = bannerImageFile
      ? await saveImage(bannerImageFile, categoryFolderPath, slug)
      : body.bannerImage?.trim() || null;

    // Insert category into database
    const categoryResult = await client.query(
      `INSERT INTO "Category" (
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
        $1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW()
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
        "updatedAt"`,
      [
        name,
        slug,
        body.description?.trim() || null,
        imageUrl,
        bannerImageUrl,
        parentId,
        isActive,
        sortOrder,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        message: "Category created successfully with uploaded images.",
        category: categoryResult.rows[0],
        folder: `public/uploads/categories/${slug}`,
      },
      { status: 201 }
    );
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (folderCreated && categoryFolderPath) {
      await rm(categoryFolderPath, {
        recursive: true,
        force: true,
      }).catch((cleanupError) => {
        console.error("Category folder cleanup error:", cleanupError);
      });
    }

    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return NextResponse.json(
        { message: "Category slug already exists." },
        { status: 409 }
      );
    }

    if (dbError.code === "EEXIST") {
      return NextResponse.json(
        {
          message:
            "A folder with this category slug already exists. Please check the uploads directory.",
        },
        { status: 409 }
      );
    }

    console.error("Category creation error:", error);

    return NextResponse.json(
      { message: "Failed to create category and upload its images." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}