
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";

import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

// export const runtime = "nodejs";

const MAX_FILES = 10;
const MAX_FILE_SIZE = 30 * 1024 * 1024;

const allowedMimeTypes = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, { params }: RouteParams) {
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

  const { id } = await params;
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json(
      { message: "Invalid product ID." },
      { status: 400 }
    );
  }

  const savedFilePaths: string[] = [];

  try {
    const formData = await request.formData();

    const files = formData.getAll("files").filter(
      (item): item is File => item instanceof File
    );

    const imageIds = formData.getAll("imageIds").map(String);
    const primaryImageId = String(formData.get("primaryImageId") ?? "");

    if (files.length === 0) {
      return NextResponse.json(
        { message: "Please select at least one image." },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { message: `You can upload a maximum of ${MAX_FILES} images.` },
        { status: 400 }
      );
    }

    if (imageIds.length !== files.length) {
      return NextResponse.json(
        { message: "Image information is incomplete." },
        { status: 400 }
      );
    }

    if (!imageIds.includes(primaryImageId)) {
      return NextResponse.json(
        { message: "Please select a valid primary image." },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (!allowedMimeTypes.has(file.type)) {
        return NextResponse.json(
          { message: "Only JPG, PNG, and WebP images are allowed." },
          { status: 400 }
        );
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { message: "Each image must be greater than 0 bytes and 30MB or less." },
          { status: 400 }
        );
      }
    }

    const productResult = await db.query(
      `SELECT "id" FROM "Product" WHERE "id" = $1 LIMIT 1`,
      [productId]
    );

    if (productResult.rows.length === 0) {
      return NextResponse.json(
        { message: "Product not found." },
        { status: 404 }
      );
    }

    const uploadDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "products",
      String(productId)
    );

    await mkdir(uploadDirectory, { recursive: true });

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const insertedImages = [];

      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        const imageId = imageIds[index];
        const extension = allowedMimeTypes.get(file.type);

        if (!extension) {
          throw new Error("Unsupported image format.");
        }

        const filename = `${randomUUID()}${extension}`;
        const absolutePath = path.join(uploadDirectory, filename);
        const imageUrl = `/uploads/products/${productId}/${filename}`;

        const buffer = Buffer.from(await file.arrayBuffer());

        await writeFile(absolutePath, buffer);
        savedFilePaths.push(absolutePath);

        const isPrimary = imageId === primaryImageId;

        const imageResult = await client.query(
          `INSERT INTO "ProductImage" (
            "productId",
            "imageUrl",
            "altText",
            "sortOrder",
            "isPrimary",
            "createdAt"
          )
          VALUES ($1, $2, $3, $4, $5, NOW())
          RETURNING "id", "imageUrl", "altText", "sortOrder", "isPrimary"`,
          [
            productId,
            imageUrl,
            file.name,
            index,
            isPrimary,
          ]
        );

        insertedImages.push(imageResult.rows[0]);
      }

      await client.query("COMMIT");

      return NextResponse.json(
        {
          message: "Product images uploaded successfully.",
          images: insertedImages,
        },
        { status: 201 }
      );
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    await Promise.all(
      savedFilePaths.map((filePath) =>
        unlink(filePath).catch(() => {})
      )
    );

    console.error("Product image upload error:", error);

    return NextResponse.json(
      { message: "Failed to upload product images." },
      { status: 500 }
    );
  }
}
