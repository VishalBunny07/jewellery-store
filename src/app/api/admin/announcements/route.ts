
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

// export const dynamic = "force-dynamic";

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
        "id",
        "message",
        "displayMode",
        "isPublished",
        "isHidden",
        "sortOrder",
        "startsAt",
        "endsAt",
        "createdAt",
        "updatedAt"
      FROM "Announcement"
      ORDER BY "sortOrder" ASC, "createdAt" DESC
      `
    );

    return NextResponse.json({ announcements: result.rows });
  } catch (error) {
    console.error("Failed to fetch admin announcements:", error);

    return NextResponse.json(
      { message: "Failed to fetch announcements." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();

  if (auth.error) {
    return auth.error;
  }

  try {
    const body = await request.json();

    const message =
      typeof body.message === "string" ? body.message.trim() : "";

    const displayMode = body.displayMode;
    const sortOrder = Number(body.sortOrder ?? 0);

    const startsAt = body.startsAt || null;
    const endsAt = body.endsAt || null;

    if (!message) {
      return NextResponse.json(
        { message: "Announcement message is required." },
        { status: 400 }
      );
    }

    if (message.length > 1000) {
      return NextResponse.json(
        { message: "Announcement message cannot exceed 1000 characters." },
        { status: 400 }
      );
    }

    if (!["STATIC", "ANIMATED"].includes(displayMode)) {
      return NextResponse.json(
        { message: "Display mode must be STATIC or ANIMATED." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(sortOrder)) {
      return NextResponse.json(
        { message: "Sort order must be an integer." },
        { status: 400 }
      );
    }

    const parsedStartsAt = startsAt ? new Date(startsAt) : null;
    const parsedEndsAt = endsAt ? new Date(endsAt) : null;

    if (
      (parsedStartsAt && Number.isNaN(parsedStartsAt.getTime())) ||
      (parsedEndsAt && Number.isNaN(parsedEndsAt.getTime()))
    ) {
      return NextResponse.json(
        { message: "Invalid announcement schedule date." },
        { status: 400 }
      );
    }

    if (
      parsedStartsAt &&
      parsedEndsAt &&
      parsedEndsAt <= parsedStartsAt
    ) {
      return NextResponse.json(
        { message: "End date must be later than start date." },
        { status: 400 }
      );
    }

    const result = await db.query(
      `
      INSERT INTO "Announcement" (
        "message",
        "displayMode",
        "sortOrder",
        "startsAt",
        "endsAt",
        "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
      RETURNING *
      `,
      [
        message,
        displayMode,
        sortOrder,
        parsedStartsAt,
        parsedEndsAt,
      ]
    );

    return NextResponse.json(
      {
        message: "Announcement created successfully.",
        announcement: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create announcement:", error);

    return NextResponse.json(
      { message: "Failed to create announcement." },
      { status: 500 }
    );
  }
}
