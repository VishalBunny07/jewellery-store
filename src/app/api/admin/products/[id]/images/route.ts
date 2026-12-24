import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

const MAX_FILES = 10;
const MAX_FILE_SIZE = 30 * 1024 * 1024;
const allowedMimeTypes = new Map<string, string>([
  ["image/jpeg", ".jpg"], ["image/png", ".png"], ["image/webp", ".webp"],
]);
type RouteParams = { params: Promise<{ id: string }> };

async function adminProductId(params: RouteParams) {
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ message: "Unauthorized. Please log in." }, { status: 401 }) };
  if (user.role !== "ADMIN") return { response: NextResponse.json({ message: "Forbidden. Admin access is required." }, { status: 403 }) };
  const { id } = await params.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) return { response: NextResponse.json({ message: "Invalid product ID." }, { status: 400 }) };
  const product = await db.query(`SELECT "id" FROM "Product" WHERE "id" = $1 LIMIT 1`, [productId]);
  if (!product.rows.length) return { response: NextResponse.json({ message: "Product not found." }, { status: 404 }) };
  return { productId };
}

export async function POST(request: Request, context: RouteParams) {
  const auth = await adminProductId(context);
  if ("response" in auth) return auth.response;
  const productId = auth.productId;
  const savedFilePaths: string[] = [];
  try {
    const formData = await request.formData();
    const files = formData.getAll("files").filter((item): item is File => item instanceof File);
    const imageIds = formData.getAll("imageIds").map(String);
    const primaryImageId = String(formData.get("primaryImageId") ?? "");
    if (!files.length) return NextResponse.json({ message: "Please select at least one image." }, { status: 400 });
    if (files.length > MAX_FILES) return NextResponse.json({ message: `You can upload a maximum of ${MAX_FILES} images.` }, { status: 400 });
    if (imageIds.length !== files.length || !imageIds.includes(primaryImageId)) return NextResponse.json({ message: "Image information is incomplete or primary image is invalid." }, { status: 400 });
    for (const file of files) {
      if (!allowedMimeTypes.has(file.type)) return NextResponse.json({ message: "Only JPG, PNG, and WebP images are allowed." }, { status: 400 });
      if (!file.size || file.size > MAX_FILE_SIZE) return NextResponse.json({ message: "Each image must be greater than 0 bytes and 30MB or less." }, { status: 400 });
    }
    const directory = path.join(process.cwd(), "public", "uploads", "products", String(productId));
    await mkdir(directory, { recursive: true });
    const client = await db.connect();
    try {
      await client.query("BEGIN");
      const currentPrimary = await client.query(`SELECT "id" FROM "ProductImage" WHERE "productId"=$1 AND "isPrimary"=true LIMIT 1`, [productId]);
      const nextOrder = await client.query(`SELECT COALESCE(MAX("sortOrder"), -1)+1 AS "nextOrder" FROM "ProductImage" WHERE "productId"=$1`, [productId]);
      const startingOrder = Number(nextOrder.rows[0].nextOrder);
      const insertedImages = [];
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        const extension = allowedMimeTypes.get(file.type);
        if (!extension) throw new Error("Unsupported image format.");
        const filename = `${randomUUID()}${extension}`;
        const absolutePath = path.join(directory, filename);
        await writeFile(absolutePath, Buffer.from(await file.arrayBuffer()));
        savedFilePaths.push(absolutePath);
        const isPrimary = currentPrimary.rows.length === 0 && imageIds[index] === primaryImageId;
        const inserted = await client.query(`INSERT INTO "ProductImage" ("productId","imageUrl","altText","sortOrder","isPrimary","createdAt") VALUES ($1,$2,$3,$4,$5,NOW()) RETURNING "id","imageUrl","altText","sortOrder","isPrimary"`, [productId, `/uploads/products/${productId}/${filename}`, file.name, startingOrder + index, isPrimary]);
        insertedImages.push(inserted.rows[0]);
      }
      await client.query("COMMIT");
      return NextResponse.json({ message: "Product images uploaded successfully.", images: insertedImages }, { status: 201 });
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally { client.release(); }
  } catch (error) {
    await Promise.all(savedFilePaths.map(filePath => unlink(filePath).catch(() => {})));
    console.error("Product image upload error:", error);
    return NextResponse.json({ message: error instanceof Error ? error.message : "Failed to upload product images." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteParams) {
  const auth = await adminProductId(context);
  if ("response" in auth) return auth.response;
  const productId = auth.productId;
  let body: { action?: string; imageId?: number; imageIds?: number[] };
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 }); }
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    if (body.action === "set-primary") {
      const imageId = Number(body.imageId);
      const image = await client.query(`SELECT "id" FROM "ProductImage" WHERE "id"=$1 AND "productId"=$2`, [imageId, productId]);
      if (!image.rows.length) { await client.query("ROLLBACK"); return NextResponse.json({ message: "Image not found for this product." }, { status: 404 }); }
      await client.query(`UPDATE "ProductImage" SET "isPrimary"=false WHERE "productId"=$1`, [productId]);
      await client.query(`UPDATE "ProductImage" SET "isPrimary"=true WHERE "id"=$1 AND "productId"=$2`, [imageId, productId]);
    } else if (body.action === "reorder") {
      if (!Array.isArray(body.imageIds) || body.imageIds.some(id => !Number.isInteger(id))) { await client.query("ROLLBACK"); return NextResponse.json({ message: "Invalid image order." }, { status: 400 }); }
      const existing = await client.query(`SELECT "id" FROM "ProductImage" WHERE "productId"=$1 ORDER BY "id"`, [productId]);
      const expected = existing.rows.map((row: { id: number }) => Number(row.id)).sort((a: number,b: number) => a-b);
      const supplied = body.imageIds.slice().sort((a,b) => a-b);
      if (expected.length !== supplied.length || expected.some((id: number,index: number) => id !== supplied[index])) { await client.query("ROLLBACK"); return NextResponse.json({ message: "The order must include each existing image exactly once." }, { status: 400 }); }
      for (let index=0; index<body.imageIds.length; index++) await client.query(`UPDATE "ProductImage" SET "sortOrder"=$1 WHERE "id"=$2 AND "productId"=$3`, [index, body.imageIds[index], productId]);
    } else { await client.query("ROLLBACK"); return NextResponse.json({ message: "Unsupported image action." }, { status: 400 }); }
    await client.query("COMMIT");
    return NextResponse.json({ message: body.action === "set-primary" ? "Primary image updated." : "Image order updated." });
  } catch (error) { await client.query("ROLLBACK").catch(()=>{}); console.error("Product image update error:",error); return NextResponse.json({ message: "Failed to update product images." }, { status: 500 }); }
  finally { client.release(); }
}

export async function DELETE(request: Request, context: RouteParams) {
  const auth = await adminProductId(context);
  if ("response" in auth) return auth.response;
  const productId = auth.productId;
  let body: { imageId?: number };
  try { body = await request.json(); } catch { return NextResponse.json({ message: "Invalid JSON body." }, { status: 400 }); }
  const imageId = Number(body.imageId);
  if (!Number.isInteger(imageId) || imageId <= 0) return NextResponse.json({ message: "Invalid image ID." }, { status: 400 });
  const client = await db.connect();
  let imageUrl = "";
  let wasPrimary = false;
  try {
    await client.query("BEGIN");
    const image = await client.query(`SELECT "imageUrl","isPrimary" FROM "ProductImage" WHERE "id"=$1 AND "productId"=$2 FOR UPDATE`, [imageId, productId]);
    if (!image.rows.length) { await client.query("ROLLBACK"); return NextResponse.json({ message: "Image not found for this product." }, { status: 404 }); }
    imageUrl = String(image.rows[0].imageUrl);
    wasPrimary = Boolean(image.rows[0].isPrimary);
    await client.query(`DELETE FROM "ProductImage" WHERE "id"=$1 AND "productId"=$2`, [imageId, productId]);
    const remaining = await client.query(`SELECT "id" FROM "ProductImage" WHERE "productId"=$1 ORDER BY "sortOrder" ASC,"id" ASC`, [productId]);
    for (let index=0; index<remaining.rows.length; index++) await client.query(`UPDATE "ProductImage" SET "sortOrder"=$1 WHERE "id"=$2`, [index, remaining.rows[index].id]);
    if (wasPrimary && remaining.rows.length) await client.query(`UPDATE "ProductImage" SET "isPrimary"=true WHERE "id"=$1`, [remaining.rows[0].id]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK").catch(()=>{}); console.error("Product image delete error:",error); return NextResponse.json({ message: "Failed to remove product image." }, { status: 500 }); }
  finally { client.release(); }
  const relativePath = imageUrl.replace(/^\//, "");
  const expectedPrefix = `uploads/products/${productId}/`;
  if (relativePath.startsWith(expectedPrefix) && !relativePath.includes("..")) await unlink(path.join(process.cwd(), "public", relativePath)).catch(error => console.warn("Image file cleanup failed:", error));
  return NextResponse.json({ message: "Product image removed." });
}
