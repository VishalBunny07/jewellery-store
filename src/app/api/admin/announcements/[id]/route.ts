
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

// export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  const authError = await authorizeAdmin();

  if (authError) {
    return authError;
  }

  try {
    const { id: idParam } = await params;
    const id = Number(idParam);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Invalid announcement ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    const allowedFields = [
      "message",
      "displayMode",
      "isPublished",
      "isHidden",
      "sortOrder",
      "startsAt",
      "endsAt",
    ] as const;

    const updates: Record<string, unknown> = {};
    const values: unknown[] = [];

    for (const field of allowedFields) {
      if (!(field in body)) continue;

      let value = body[field];

      if (field === "message") {
        if (typeof value !== "string" || !value.trim()) {
          return NextResponse.json(
            { message: "Announcement message is required." },
            { status: 400 }
          );
        }

        value = value.trim();

        if (value.length > 1000) {
          return NextResponse.json(
            { message: "Message cannot exceed 1000 characters." },
            { status: 400 }
          );
        }
      }

      if (field === "displayMode") {
        if (!["STATIC", "ANIMATED"].includes(value)) {
          return NextResponse.json(
            { message: "Display mode must be STATIC or ANIMATED." },
            { status: 400 }
          );
        }
      }

      if (field === "isPublished" || field === "isHidden") {
        if (typeof value !== "boolean") {
          return NextResponse.json(
            { message: `${field} must be a boolean.` },
            { status: 400 }
          );
        }
      }

      if (field === "sortOrder") {
        if (!Number.isInteger(value)) {
          return NextResponse.json(
            { message: "Sort order must be an integer." },
            { status: 400 }
          );
        }
      }

      if (field === "startsAt" || field === "endsAt") {
        if (value === null || value === "") {
          value = null;
        } else {
          const date = new Date(value);

          if (Number.isNaN(date.getTime())) {
            return NextResponse.json(
              { message: `Invalid ${field} date.` },
              { status: 400 }
            );
          }

          value = date;
        }
      }

      updates[field] = value;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: "No valid fields provided to update." },
        { status: 400 }
      );
    }

    const existing = await db.query(
      `SELECT "startsAt", "endsAt" FROM "Announcement" WHERE "id" = $1`,
      [id]
    );

    if (existing.rows.length === 0) {
      return NextResponse.json(
        { message: "Announcement not found." },
        { status: 404 }
      );
    }

    const startsAt =
      "startsAt" in updates
        ? updates.startsAt
        : existing.rows[0].startsAt;

    const endsAt =
      "endsAt" in updates
        ? updates.endsAt
        : existing.rows[0].endsAt;

    if (startsAt && endsAt && new Date(endsAt as string) <= new Date(startsAt as string)) {
      return NextResponse.json(
        { message: "End date must be later than start date." },
        { status: 400 }
      );
    }

    const setClauses = Object.entries(updates).map(([field, value]) => {
      values.push(value);
      return `"${field}" = $${values.length}`;
    });

    values.push(id);

    const result = await db.query(
      `
      UPDATE "Announcement"
      SET ${setClauses.join(", ")},
          "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = $${values.length}
      RETURNING *
      `,
      values
    );

    return NextResponse.json({
      message: "Announcement updated successfully.",
      announcement: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to update announcement:", error);

    return NextResponse.json(
      { message: "Failed to update announcement." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  const authError = await authorizeAdmin();

  if (authError) {
    return authError;
  }

  try {
    const { id: idParam } = await params;
    const id = Number(idParam);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Invalid announcement ID." },
        { status: 400 }
      );
    }

    const result = await db.query(
      `DELETE FROM "Announcement" WHERE "id" = $1 RETURNING "id"`,
      [id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { message: "Announcement not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Announcement deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete announcement:", error);

    return NextResponse.json(
      { message: "Failed to delete announcement." },
      { status: 500 }
    );
  }
}
