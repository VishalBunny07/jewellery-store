import { NextResponse, connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { unlink } from "node:fs/promises";
import path from "node:path";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  await connection();

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ message: "Forbidden." }, { status: 403 });

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ message: "Invalid product ID." }, { status: 400 });
  }

  const client = await db.connect();
  let imageUrls: string[] = [];

  try {
    await client.query("BEGIN");

    const productResult = await client.query(
      `SELECT "id" FROM "Product" WHERE "id"=$1 FOR UPDATE`,
      [id],
    );
    if (!productResult.rows[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({ message: "Product not found." }, { status: 404 });
    }

    const imagesResult = await client.query(
      `SELECT "imageUrl" FROM "ProductImage" WHERE "productId"=$1`,
      [id],
    );
    imageUrls = imagesResult.rows.map((row: { imageUrl: string }) => row.imageUrl);

    await client.query(`DELETE FROM "ProductImage" WHERE "productId"=$1`, [id]);
    await client.query(`DELETE FROM "Inventory" WHERE "productId"=$1`, [id]);
    await client.query(`DELETE FROM "Product" WHERE "id"=$1`, [id]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    const pgError = error as { code?: string };
    if (pgError.code === "23503") {
      return NextResponse.json(
        { message: "This product is referenced by order or other records and cannot be permanently deleted. Use Archive Product instead." },
        { status: 409 },
      );
    }
    console.error("Permanent product deletion error:", error);
    return NextResponse.json({ message: "Unable to permanently delete product." }, { status: 500 });
  } finally {
    client.release();
  }

  // Remove uploaded files only when they are inside this product's public uploads directory.
  const allowedDir = path.resolve(process.cwd(), "public", "uploads", "products", String(id));
  for (const imageUrl of imageUrls) {
    if (!imageUrl.startsWith(`/uploads/products/${id}/`)) continue;
    const candidate = path.resolve(process.cwd(), "public", imageUrl.replace(/^\//, ""));
    if (!candidate.startsWith(`${allowedDir}${path.sep}`)) continue;
    try { await unlink(candidate); } catch { /* Missing files are already effectively removed. */ }
  }

  return NextResponse.json({ message: "Product permanently deleted." });
}
