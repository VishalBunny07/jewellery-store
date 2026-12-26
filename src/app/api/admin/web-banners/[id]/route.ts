
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const ALLOWED_PLACEMENTS = [
  "HOMEPAGE",
  "RINGS",
  "EARRINGS",
  "NECKLACES",
  "BRACELETS",
  "MANGALSUTRA",
  "GIFTING",
  "COLLECTIONS",
  "CUSTOM",
];

async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  return user;
}

function parseDate(value: unknown): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  if (typeof value !== "string") {
    return undefined;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return date;
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const user = await requireAdmin();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const bannerId = Number(id);

    if (!Number.isInteger(bannerId) || bannerId <= 0) {
      return NextResponse.json(
        { error: "Invalid banner ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const existingResult = await db.query(
      `
      SELECT "id", "startsAt", "endsAt"
      FROM "WebBanner"
      WHERE "id" = $1
      `,
      [bannerId]
    );

    if (existingResult.rows.length === 0) {
      return NextResponse.json(
        { error: "Banner not found" },
        { status: 404 }
      );
    }

    const existing = existingResult.rows[0];

    const fields: string[] = [];
    const values: unknown[] = [];

    function addField(column: string, value: unknown) {
      values.push(value);
      fields.push(`"${column}" = $${values.length}`);
    }

    // Title
    if (body.title !== undefined) {
      if (
        typeof body.title !== "string" ||
        body.title.trim().length === 0
      ) {
        return NextResponse.json(
          { error: "Title is required" },
          { status: 400 }
        );
      }

      addField("title", body.title.trim());
    }

    // Display Banner Title
    if (body.showTitle !== undefined) {
      if (typeof body.showTitle !== "boolean") {
        return NextResponse.json(
          { error: "Invalid banner title visibility" },
          { status: 400 }
        );
      }

      addField("showTitle", body.showTitle);
    }

    // Subtitle
    if (body.subtitle !== undefined) {
      if (
        body.subtitle !== null &&
        typeof body.subtitle !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid subtitle" },
          { status: 400 }
        );
      }

      addField(
        "subtitle",
        typeof body.subtitle === "string"
          ? body.subtitle.trim() || null
          : null
      );
    }

    // Placement
    if (body.placement !== undefined) {
      if (!ALLOWED_PLACEMENTS.includes(body.placement)) {
        return NextResponse.json(
          { error: "Invalid banner placement" },
          { status: 400 }
        );
      }

      addField("placement", body.placement);
    }

    // Desktop image
    if (body.desktopImage !== undefined) {
      if (
        typeof body.desktopImage !== "string" ||
        body.desktopImage.trim().length === 0
      ) {
        return NextResponse.json(
          { error: "Desktop image is required" },
          { status: 400 }
        );
      }

      addField("desktopImage", body.desktopImage.trim());
    }

    // Mobile image
    if (body.mobileImage !== undefined) {
      if (
        body.mobileImage !== null &&
        typeof body.mobileImage !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid mobile image" },
          { status: 400 }
        );
      }

      addField(
        "mobileImage",
        typeof body.mobileImage === "string"
          ? body.mobileImage.trim() || null
          : null
      );
    }

    // Button text
    if (body.buttonText !== undefined) {
      if (
        body.buttonText !== null &&
        typeof body.buttonText !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid button text" },
          { status: 400 }
        );
      }

      addField(
        "buttonText",
        typeof body.buttonText === "string"
          ? body.buttonText.trim() || null
          : null
      );
    }

    // Button URL
    if (body.buttonUrl !== undefined) {
      if (
        body.buttonUrl !== null &&
        typeof body.buttonUrl !== "string"
      ) {
        return NextResponse.json(
          { error: "Invalid button URL" },
          { status: 400 }
        );
      }

      addField(
        "buttonUrl",
        typeof body.buttonUrl === "string"
          ? body.buttonUrl.trim() || null
          : null
      );
    }

    // Priority
    if (body.priority !== undefined) {
      const priority = Number(body.priority);

      if (!Number.isInteger(priority) || priority < 1) {
        return NextResponse.json(
          { error: "Priority must be a positive integer" },
          { status: 400 }
        );
      }

      addField("priority", priority);
    }

    // Publish status
    if (body.isPublished !== undefined) {
      if (typeof body.isPublished !== "boolean") {
        return NextResponse.json(
          { error: "Invalid publish status" },
          { status: 400 }
        );
      }

      addField("isPublished", body.isPublished);
    }

    // Hidden status
    if (body.isHidden !== undefined) {
      if (typeof body.isHidden !== "boolean") {
        return NextResponse.json(
          { error: "Invalid hidden status" },
          { status: 400 }
        );
      }

      addField("isHidden", body.isHidden);
    }

    // Schedule dates
    let startsAt: Date | null =
      existing.startsAt ? new Date(existing.startsAt) : null;

    let endsAt: Date | null =
      existing.endsAt ? new Date(existing.endsAt) : null;

    if (body.startsAt !== undefined) {
      const parsed = parseDate(body.startsAt);

      if (parsed === undefined) {
        return NextResponse.json(
          { error: "Invalid start date" },
          { status: 400 }
        );
      }

      startsAt = parsed;
      addField("startsAt", parsed);
    }

    if (body.endsAt !== undefined) {
      const parsed = parseDate(body.endsAt);

      if (parsed === undefined) {
        return NextResponse.json(
          { error: "Invalid end date" },
          { status: 400 }
        );
      }

      endsAt = parsed;
      addField("endsAt", parsed);
    }

    if (
      startsAt &&
      endsAt &&
      endsAt.getTime() <= startsAt.getTime()
    ) {
      return NextResponse.json(
        { error: "End date must be after start date" },
        { status: 400 }
      );
    }

    if (fields.length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update" },
        { status: 400 }
      );
    }

    values.push(bannerId);

    const updateQuery = `
      UPDATE "WebBanner"
      SET ${fields.join(", ")},
          "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = $${values.length}
      RETURNING *
    `;

    const result = await db.query(updateQuery, values);

    return NextResponse.json({
      message: "Banner updated successfully",
      banner: result.rows[0],
    });
  } catch (error) {
    console.error("PATCH WebBanner error:", error);

    return NextResponse.json(
      { error: "Failed to update banner" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const user = await requireAdmin();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const bannerId = Number(id);

    if (!Number.isInteger(bannerId) || bannerId <= 0) {
      return NextResponse.json(
        { error: "Invalid banner ID" },
        { status: 400 }
      );
    }

    const result = await db.query(
      `
      DELETE FROM "WebBanner"
      WHERE "id" = $1
      RETURNING "id"
      `,
      [bannerId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Banner not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Banner deleted successfully",
      id: result.rows[0].id,
    });
  } catch (error) {
    console.error("DELETE WebBanner error:", error);

    return NextResponse.json(
      { error: "Failed to delete banner" },
      { status: 500 }
    );
  }
}
