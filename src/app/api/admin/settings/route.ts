import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      error: NextResponse.json(
        { message: "Unauthorized. Please log in." },
        { status: 401 }
      ),
    };
  }

  if (user.role !== "ADMIN") {
    return {
      error: NextResponse.json(
        { message: "Forbidden. Admin access is required." },
        { status: 403 }
      ),
    };
  }

  return { user };
}

export async function GET() {
  const auth = await requireAdmin();

  if (auth.error) {
    return auth.error;
  }

  try {
    const result = await db.query(
      `
      SELECT
        "settings",
        "updatedAt"
      FROM "StoreSettings"
      WHERE "id" = 1
      `
    );

    return NextResponse.json({
      settings: result.rows[0]?.settings ?? {},
      updatedAt: result.rows[0]?.updatedAt ?? null,
    });
  } catch (error) {
    console.error("Failed to fetch store settings:", error);

    return NextResponse.json(
      { message: "Failed to fetch store settings." },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();

  if (auth.error) {
    return auth.error;
  }

  try {
    const body = await request.json();
    const settings = body.settings;

    if (
      !settings ||
      typeof settings !== "object" ||
      Array.isArray(settings)
    ) {
      return NextResponse.json(
        { message: "Valid settings object is required." },
        { status: 400 }
      );
    }

    const result = await db.query(
      `
      INSERT INTO "StoreSettings" (
        "id",
        "settings",
        "updatedAt"
      )
      VALUES (1, $1::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT ("id")
      DO UPDATE SET
        "settings" = EXCLUDED."settings",
        "updatedAt" = CURRENT_TIMESTAMP
      RETURNING "settings", "updatedAt"
      `,
      [JSON.stringify(settings)]
    );

    return NextResponse.json({
      message: "Store settings saved successfully.",
      settings: result.rows[0].settings,
      updatedAt: result.rows[0].updatedAt,
    });
  } catch (error) {
    console.error("Failed to save store settings:", error);

    return NextResponse.json(
      { message: "Failed to save store settings." },
      { status: 500 }
    );
  }
}