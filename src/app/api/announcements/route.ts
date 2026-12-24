
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await db.query(
      `
      SELECT
        "id",
        "message",
        "displayMode",
        "sortOrder"
      FROM "Announcement"
      WHERE
        "isPublished" = TRUE
        AND "isHidden" = FALSE
        AND ("startsAt" IS NULL OR "startsAt" <= CURRENT_TIMESTAMP)
        AND ("endsAt" IS NULL OR "endsAt" > CURRENT_TIMESTAMP)
      ORDER BY
        "sortOrder" ASC,
        "createdAt" DESC
      `
    );

    return NextResponse.json(
      { announcements: result.rows },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Failed to fetch announcements:", error);

    return NextResponse.json(
      { message: "Failed to fetch announcements." },
      { status: 500 }
    );
  }
}
