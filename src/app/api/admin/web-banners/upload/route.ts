
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30 MB

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const BANNER_FOLDER_MAP: Record<string, string> = {
  HOMEPAGE: "homepage",
  RINGS: "rings",
  EARRINGS: "earrings",
  NECKLACES: "necklaces",
  BRACELETS: "bracelets",
  MANGALSUTRA: "mangalsutra",
  GIFTING: "gifting",
  COLLECTIONS: "collections",
  CUSTOM: "custom",
};

export async function POST(request: NextRequest) {
  try {
    // ADMIN Authentication
    const user = await getCurrentUser();

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Read FormData
    const formData = await request.formData();

    const file = formData.get("file");
    const placement = formData.get("placement");

    // Validate File
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image file" },
        { status: 400 }
      );
    }

    // Validate Placement
    if (
      typeof placement !== "string" ||
      !BANNER_FOLDER_MAP[placement]
    ) {
      return NextResponse.json(
        { error: "Please select a valid banner placement" },
        { status: 400 }
      );
    }

    // Validate File Type
    if (!ALLOWED_TYPES[file.type]) {
      return NextResponse.json(
        {
          error: "Only JPG, PNG, and WEBP images are allowed",
        },
        { status: 400 }
      );
    }

    // Validate File Size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image size must be less than 30 MB" },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: "Uploaded image is empty" },
        { status: 400 }
      );
    }

    // Resolve Category Folder
    const folderName = BANNER_FOLDER_MAP[placement];

    // Generate Unique Filename
    const extension = ALLOWED_TYPES[file.type];
    const fileName = `${randomUUID()}${extension}`;

    // Category-Specific Upload Directory
    const uploadDirectory = path.join(
      process.cwd(),
      "public",
      "images",
      "banners",
      folderName
    );

    // Create Directory If It Does Not Exist
    await mkdir(uploadDirectory, { recursive: true });

    // Save Image
    const filePath = path.join(uploadDirectory, fileName);
    const bytes = await file.arrayBuffer();

    await writeFile(filePath, Buffer.from(bytes));

    // Public Image URL
    const imageUrl = `/images/banners/${folderName}/${fileName}`;

    return NextResponse.json(
      {
        message: "Image uploaded successfully",
        imageUrl,
        fileName,
        placement,
        folder: folderName,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Web banner image upload error:", error);

    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 }
    );
  }
}
