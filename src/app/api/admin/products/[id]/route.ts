import { NextResponse, connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

async function requireAdminResponse() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  return null;
}

function validId(value: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id: rawId } = await context.params;
  const id = validId(rawId);
  if (!id) return NextResponse.json({ message: "Invalid product ID." }, { status: 400 });

  const result = await db.query(`
    SELECT p."id", p."name", p."slug", p."sku", p."description",
      p."shortDescription", p."categoryId", p."price"::text AS "price",
      p."compareAtPrice"::text AS "compareAtPrice", p."costPrice"::text AS "costPrice",
      p."material", p."metalType", p."purity", p."weight"::text AS "weight",
      p."gender", p."occasion", p."attributes", p."isActive", p."isFeatured",
      p."isNew", p."isBestSeller",
      c."name" AS "categoryName",
      COALESCE((SELECT SUM(i."quantity") FROM "Inventory" i WHERE i."productId"=p."id"),0)::int AS "quantity",
      COALESCE((SELECT SUM(i."reserved") FROM "Inventory" i WHERE i."productId"=p."id"),0)::int AS "reserved",
      COALESCE((SELECT MAX(i."reorderLevel") FROM "Inventory" i WHERE i."productId"=p."id"),0)::int AS "reorderLevel",
      COALESCE((SELECT json_agg(json_build_object('id',pi."id",'imageUrl',pi."imageUrl",'altText',pi."altText",'sortOrder',pi."sortOrder",'isPrimary',pi."isPrimary") ORDER BY pi."isPrimary" DESC,pi."sortOrder",pi."id") FROM "ProductImage" pi WHERE pi."productId"=p."id"),'[]'::json) AS "images"
    FROM "Product" p LEFT JOIN "Category" c ON c."id"=p."categoryId"
    WHERE p."id"=$1 LIMIT 1
  `,[id]);
  if (!result.rows[0]) return NextResponse.json({ message: "Product not found." }, { status: 404 });
  return NextResponse.json({ product: result.rows[0] });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id: rawId } = await context.params;
  const id = validId(rawId);
  if (!id) return NextResponse.json({ message: "Invalid product ID." }, { status: 400 });

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ message: "Invalid request body." }, { status: 400 });
  }

  const requiredText = ["name", "slug", "sku"];
  for (const key of requiredText) {
    if (typeof body[key] !== "string" || !(body[key] as string).trim()) {
      return NextResponse.json({ message: `${key} is required.` }, { status: 400 });
    }
  }
  const categoryId = Number(body.categoryId);
  const price = Number(body.price);
  const quantity = Number(body.quantity);
  const reserved = Number(body.reserved);
  const reorderLevel = Number(body.reorderLevel);
  if (!Number.isSafeInteger(categoryId) || categoryId <= 0 ||
      !Number.isFinite(price) || price < 0 ||
      !Number.isSafeInteger(quantity) || quantity < 0 ||
      !Number.isSafeInteger(reserved) || reserved < 0 || reserved > quantity ||
      !Number.isSafeInteger(reorderLevel) || reorderLevel < 0) {
    return NextResponse.json({ message: "Please check category, price, and stock values. Reserved stock cannot exceed quantity." }, { status: 400 });
  }
  const optionalMoney = (value: unknown) => value === "" || value == null ? null : Number(value);
  const compareAtPrice = optionalMoney(body.compareAtPrice);
  const costPrice = optionalMoney(body.costPrice);
  const weight = optionalMoney(body.weight);
  if ([compareAtPrice, costPrice, weight].some(v => v !== null && (!Number.isFinite(v) || v < 0))) {
    return NextResponse.json({ message: "Optional price and weight fields must be non-negative numbers." }, { status: 400 });
  }
  const nullableText = (v: unknown) => typeof v === "string" && v.trim() ? v.trim() : null;

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const exists = await client.query(`SELECT "id" FROM "Product" WHERE "id"=$1 FOR UPDATE`,[id]);
    if (!exists.rows[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({ message: "Product not found." }, { status: 404 });
    }
    await client.query(`
      UPDATE "Product" SET
        "name"=$2,"slug"=$3,"sku"=$4,"description"=$5,"shortDescription"=$6,
        "categoryId"=$7,"price"=$8,"compareAtPrice"=$9,"costPrice"=$10,
        "material"=$11,"metalType"=$12,"purity"=$13,"weight"=$14,
        "gender"=$15,"occasion"=$16,"isActive"=$17,"isFeatured"=$18,
        "isNew"=$19,"isBestSeller"=$20,"updatedAt"=NOW()
      WHERE "id"=$1
    `,[id,(body.name as string).trim(),(body.slug as string).trim(),(body.sku as string).trim(),
      nullableText(body.description),nullableText(body.shortDescription),categoryId,price,compareAtPrice,costPrice,
      nullableText(body.material),nullableText(body.metalType),nullableText(body.purity),weight,
      nullableText(body.gender),nullableText(body.occasion),body.isActive===true,body.isFeatured===true,
      body.isNew===true,body.isBestSeller===true]);

    const inv = await client.query(`SELECT "id","reserved" FROM "Inventory" WHERE "productId"=$1 AND "sourceCode"='OWN-DEFAULT' FOR UPDATE`,[id]);
    if (inv.rows[0]) {
      if (reserved < Number(inv.rows[0].reserved)) {
        await client.query("ROLLBACK");
        return NextResponse.json({ message: "Reserved quantity cannot be reduced here. Please process reservations through orders." }, { status: 409 });
      }
      await client.query(`UPDATE "Inventory" SET "quantity"=$2,"reserved"=$3,"reorderLevel"=$4,"updatedAt"=NOW() WHERE "id"=$1`,
        [inv.rows[0].id,quantity,reserved,reorderLevel]);
    } else {
      await client.query(`INSERT INTO "Inventory" ("productId","sourceCode","sourceType","quantity","reserved","reorderLevel","createdAt","updatedAt") VALUES ($1,'OWN-DEFAULT','OWN',$2,$3,$4,NOW(),NOW())`,
        [id,quantity,reserved,reorderLevel]);
    }
    await client.query("COMMIT");
    return NextResponse.json({ message: "Product updated successfully." });
  } catch (error) {
    await client.query("ROLLBACK");
    const pgError = error as { code?: string };
    if (pgError.code === "23505") return NextResponse.json({ message: "The SKU or slug is already used by another product." }, { status: 409 });
    if (pgError.code === "23503") return NextResponse.json({ message: "Selected category does not exist." }, { status: 400 });
    console.error("Admin product update error:", error);
    return NextResponse.json({ message: "Unable to update product." }, { status: 500 });
  } finally { client.release(); }
}

// Soft-delete: archive by making inactive to preserve order/cart history.
export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const { id: rawId } = await context.params;
  const id = validId(rawId);
  if (!id) return NextResponse.json({ message: "Invalid product ID." }, { status: 400 });
  const result = await db.query(`UPDATE "Product" SET "isActive"=false,"updatedAt"=NOW() WHERE "id"=$1 RETURNING "id"`,[id]);
  if (!result.rows[0]) return NextResponse.json({ message: "Product not found." }, { status: 404 });
  return NextResponse.json({ message: "Product archived (set inactive)." });
}
