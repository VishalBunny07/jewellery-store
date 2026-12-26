import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

const VALID_PLACEMENTS = [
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

// GET: Fetch all web banners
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
        "title",
        "showTitle",
        "subtitle",
        "placement",
        "desktopImage",
        "mobileImage",
        "buttonText",
        "buttonUrl",
        "priority",
        "isPublished",
        "isHidden",
        "startsAt",
        "endsAt",
        "createdAt",
        "updatedAt"
      FROM "WebBanner"
      ORDER BY
        "priority" ASC,
        "createdAt" DESC
      `
    );

    return NextResponse.json({
      banners: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch web banners:", error);

    return NextResponse.json(
      { message: "Failed to fetch web banners." },
      { status: 500 }
    );
  }
}

// POST: Create a new web banner
export async function POST(request: NextRequest) {
  const auth = await requireAdmin();

  if (auth.error) {
    return auth.error;
  }

  try {
    const body = await request.json();

    const title =
      typeof body.title === "string"
        ? body.title.trim()
        : "";

    const showTitle = body.showTitle === true;

    const subtitle =
      typeof body.subtitle === "string"
        ? body.subtitle.trim()
        : null;

    const placement = body.placement;

    const desktopImage =
      typeof body.desktopImage === "string"
        ? body.desktopImage.trim()
        : "";

    const mobileImage =
      typeof body.mobileImage === "string"
        ? body.mobileImage.trim()
        : null;

    const buttonText =
      typeof body.buttonText === "string"
        ? body.buttonText.trim()
        : null;

    const buttonUrl =
      typeof body.buttonUrl === "string"
        ? body.buttonUrl.trim()
        : null;

    const priority = Number(body.priority ?? 1);

    const startsAt = body.startsAt || null;
    const endsAt = body.endsAt || null;

    // Validate title
    if (!title) {
      return NextResponse.json(
        { message: "Banner title is required." },
        { status: 400 }
      );
    }

    // Validate desktop image
    if (!desktopImage) {
      return NextResponse.json(
        { message: "Desktop banner image is required." },
        { status: 400 }
      );
    }

    // Validate placement
    if (!VALID_PLACEMENTS.includes(placement)) {
      return NextResponse.json(
        { message: "Invalid banner placement." },
        { status: 400 }
      );
    }

    // Validate priority
    if (!Number.isInteger(priority) || priority < 1) {
      return NextResponse.json(
        { message: "Priority must be a positive integer." },
        { status: 400 }
      );
    }

    // Validate schedule dates
    const parsedStartsAt = startsAt
      ? new Date(startsAt)
      : null;

    const parsedEndsAt = endsAt
      ? new Date(endsAt)
      : null;

    if (
      (parsedStartsAt &&
        Number.isNaN(parsedStartsAt.getTime())) ||
      (parsedEndsAt &&
        Number.isNaN(parsedEndsAt.getTime()))
    ) {
      return NextResponse.json(
        { message: "Invalid banner schedule date." },
        { status: 400 }
      );
    }

    if (
      parsedStartsAt &&
      parsedEndsAt &&
      parsedEndsAt <= parsedStartsAt
    ) {
      return NextResponse.json(
        {
          message:
            "End date must be later than start date.",
        },
        { status: 400 }
      );
    }

    // Insert banner into database
    const result = await db.query(
      `
      INSERT INTO "WebBanner" (
        "title",
        "showTitle",
        "subtitle",
        "placement",
        "desktopImage",
        "mobileImage",
        "buttonText",
        "buttonUrl",
        "priority",
        "startsAt",
        "endsAt",
        "updatedAt"
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        CURRENT_TIMESTAMP
      )
      RETURNING *
      `,
      [
        title,
        showTitle,
        subtitle,
        placement,
        desktopImage,
        mobileImage,
        buttonText,
        buttonUrl,
        priority,
        parsedStartsAt,
        parsedEndsAt,
      ]
    );

    return NextResponse.json(
      {
        message: "Web banner created successfully.",
        banner: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create web banner:", error);

    return NextResponse.json(
      { message: "Failed to create web banner." },
      { status: 500 }
    );
  }
}
