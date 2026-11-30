
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to update your profile." },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;

    const name =
      typeof data.name === "string" ? data.name.trim() : "";

    const phone =
      typeof data.phone === "string" ? data.phone.trim() : "";

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { message: "Name must contain between 2 and 80 characters." },
        { status: 400 }
      );
    }

    if (
      phone.length > 30 ||
      (phone.length > 0 && !/^[+\d\s().-]+$/.test(phone))
    ) {
      return NextResponse.json(
        { message: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    const normalizedPhone = phone || null;

    const result = await db.query(
      `UPDATE "User"
       SET
         "name" = $1,
         "phone" = $2,
         "updatedAt" = NOW()
       WHERE "id" = $3
         AND "role" = 'CUSTOMER'
         AND "status" = 'ACTIVE'
         AND "emailVerified" = TRUE
       RETURNING "id", "name", "email", "phone"`,
      [name, normalizedPhone, user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { message: "Unable to update your profile." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your profile has been updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Profile update error:", error);

    return NextResponse.json(
      { message: "Unable to update your profile. Please try again later." },
      { status: 500 }
    );
  }
}
