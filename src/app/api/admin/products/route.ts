
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

type ProductPayload = {
  name?: string;
  sku?: string;
  slug?: string;
  categoryId?: string | number;
  description?: string;
  shortDescription?: string;
  sellingPrice?: string | number;
  discountedPrice?: string | number;
  costPrice?: string | number;
  material?: string;
  metalType?: string;
  purity?: string;
  weight?: string | number;
  gender?: string;
  occasion?: string;
  stock?: string | number;
  isActive?: boolean;
  isFeatured?: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
};

function parseOptionalDecimal(value: unknown): number | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error("Optional numeric fields must be valid non-negative numbers.");
  }

  return parsed;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(request: Request) {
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

  let client;

  try {
    const body = (await request.json()) as ProductPayload;

    const name = body.name?.trim();
    const sku = body.sku?.trim().toUpperCase();
    const categoryId = Number(body.categoryId);
    const sellingPrice = Number(body.sellingPrice);
    const stock = Number(body.stock ?? 0);

    if (!name || !sku || !body.categoryId) {
      return NextResponse.json(
        { message: "Product name, SKU, and category are required." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { message: "Invalid category." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      return NextResponse.json(
        { message: "Selling price must be greater than zero." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(stock) || stock < 0) {
      return NextResponse.json(
        { message: "Stock must be a non-negative whole number." },
        { status: 400 }
      );
    }

    const compareAtPrice = parseOptionalDecimal(body.discountedPrice);
    const costPrice = parseOptionalDecimal(body.costPrice);
    const weight = parseOptionalDecimal(body.weight);

    if (
      compareAtPrice !== null &&
      compareAtPrice <= sellingPrice
    ) {
      return NextResponse.json(
        { message: "Original price must be greater than selling price." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(body.slug?.trim() || name);

    if (!baseSlug) {
      return NextResponse.json(
        { message: "Could not generate a valid product slug." },
        { status: 400 }
      );
    }

    client = await db.connect();
    await client.query("BEGIN");

    const categoryResult = await client.query(
      `SELECT "id"
       FROM "Category"
       WHERE "id" = $1 AND "isActive" = TRUE
       LIMIT 1`,
      [categoryId]
    );

    if (categoryResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { message: "Selected category is not active or does not exist." },
        { status: 400 }
      );
    }

    // Generate a unique slug.
    let slug = baseSlug;
    let suffix = 1;

    while (true) {
      const slugResult = await client.query(
        `SELECT "id" FROM "Product" WHERE "slug" = $1 LIMIT 1`,
        [slug]
      );

      if (slugResult.rows.length === 0) {
        break;
      }

      slug = `${baseSlug}-${suffix}`;
      suffix++;
    }

    const productResult = await client.query(
      `INSERT INTO "Product" (
        "name",
        "slug",
        "sku",
        "description",
        "shortDescription",
        "categoryId",
        "price",
        "compareAtPrice",
        "costPrice",
        "material",
        "metalType",
        "purity",
        "weight",
        "gender",
        "occasion",
        "isActive",
        "isFeatured",
        "isNew",
        "isBestSeller",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14, $15, $16, $17,
        $18, $19, NOW(), NOW()
      )
      RETURNING "id", "name", "sku", "slug"`,
      [
        name,
        slug,
        sku,
        body.description?.trim() || null,
        body.shortDescription?.trim() || null,
        categoryId,
        sellingPrice,
        compareAtPrice,
        costPrice,
        body.material?.trim() || null,
        body.metalType?.trim() || null,
        body.purity?.trim() || null,
        weight,
        body.gender?.trim() || null,
        body.occasion?.trim() || null,
        body.isActive ?? true,
        body.isFeatured ?? false,
        body.isNew ?? false,
        body.isBestSeller ?? false,
      ]
    );

    const product = productResult.rows[0];

    // Create initial stock record.
    await client.query(
      `INSERT INTO "Inventory" (
        "productId",
        "sourceCode",
        "sourceType",
        "quantity",
        "reserved",
        "reorderLevel",
        "createdAt",
        "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())`,
      [product.id, "OWN-DEFAULT", "OWN", stock, 0, 0]
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        message: "Product created successfully.",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (
      error instanceof Error &&
      error.message.includes("Optional numeric fields")
    ) {
      return NextResponse.json(
        { message: error.message },
        { status: 400 }
      );
    }

    const dbError = error as { code?: string };

    if (dbError.code === "23505") {
      return NextResponse.json(
        { message: "SKU already exists. Please use a unique SKU." },
        { status: 409 }
      );
    }

    console.error("Product creation error:", error);

    return NextResponse.json(
      { message: "Failed to create product." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
