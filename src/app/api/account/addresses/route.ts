
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

const MAX_ADDRESSES = 5;

const ADDRESS_TYPES = ["HOME", "WORK", "OTHER"] as const;

export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to view your addresses." },
        { status: 401 }
      );
    }

    // Add this check after the null check
    if (user.role !== "CUSTOMER") {
      return NextResponse.json(
        { message: "You are not authorized to access customer addresses." },
        { status: 403 }
      );
    }

    const result = await db.query(
      `SELECT
        "id",
        "fullName",
        "phone",
        "addressLine1",
        "addressLine2",
        "landmark",
        "city",
        "state",
        "postalCode",
        "country",
        "addressType",
        "isDefault",
        "createdAt",
        "updatedAt"
      FROM "Address"
      WHERE "userId" = $1
      ORDER BY "isDefault" DESC, "createdAt" DESC`,
      [user.id]
    );

    return NextResponse.json({
      success: true,
      addresses: result.rows,
      limit: MAX_ADDRESSES,
      remaining: Math.max(0, MAX_ADDRESSES - result.rows.length),
    });
  } catch (error) {
    console.error("Fetch customer addresses error:", error);

    return NextResponse.json(
      { message: "Unable to load your addresses. Please try again later." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to add an address." },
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

    const fullName =
      typeof data.fullName === "string" ? data.fullName.trim() : "";

    const phone =
      typeof data.phone === "string" ? data.phone.trim() : "";

    const addressLine1 =
      typeof data.addressLine1 === "string"
        ? data.addressLine1.trim()
        : "";

    const addressLine2 =
      typeof data.addressLine2 === "string"
        ? data.addressLine2.trim()
        : "";

    const landmark =
      typeof data.landmark === "string" ? data.landmark.trim() : "";

    const city =
      typeof data.city === "string" ? data.city.trim() : "";

    const state =
      typeof data.state === "string" ? data.state.trim() : "";

    const postalCode =
      typeof data.postalCode === "string"
        ? data.postalCode.trim()
        : "";

    const country =
      typeof data.country === "string" ? data.country.trim() : "India";

    const addressType =
      typeof data.addressType === "string"
        ? data.addressType.toUpperCase()
        : "HOME";

    const isDefault = data.isDefault === true;

    if (fullName.length < 2 || fullName.length > 80) {
      return NextResponse.json(
        { message: "Full name must contain between 2 and 80 characters." },
        { status: 400 }
      );
    }

    if (
      phone.length < 7 ||
      phone.length > 30 ||
      !/^[+\d\s().-]+$/.test(phone)
    ) {
      return NextResponse.json(
        { message: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    if (!addressLine1 || addressLine1.length > 200) {
      return NextResponse.json(
        { message: "Address line 1 is required and must not exceed 200 characters." },
        { status: 400 }
      );
    }

    if (addressLine2.length > 200 || landmark.length > 150) {
      return NextResponse.json(
        { message: "Address details exceed the allowed length." },
        { status: 400 }
      );
    }

    if (
      city.length < 2 ||
      city.length > 100 ||
      state.length < 2 ||
      state.length > 100
    ) {
      return NextResponse.json(
        { message: "Please enter a valid city and state." },
        { status: 400 }
      );
    }

    if (
      postalCode.length < 3 ||
      postalCode.length > 12 ||
      !/^[a-zA-Z0-9\s-]+$/.test(postalCode)
    ) {
      return NextResponse.json(
        { message: "Please enter a valid postal code." },
        { status: 400 }
      );
    }

    if (country.length < 2 || country.length > 80) {
      return NextResponse.json(
        { message: "Please enter a valid country." },
        { status: 400 }
      );
    }

    if (!(ADDRESS_TYPES as readonly string[]).includes(addressType)) {
      return NextResponse.json(
        { message: "Please select Home, Work, or Other as the address type." },
        { status: 400 }
      );
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      // Lock the customer row to prevent concurrent address-limit violations.
      const customer = await client.query(
        `SELECT "id"
         FROM "User"
         WHERE "id" = $1
           AND "role" = 'CUSTOMER'
           AND "status" = 'ACTIVE'
           AND "emailVerified" = TRUE
         FOR UPDATE`,
        [user.id]
      );

      if (customer.rowCount === 0) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { message: "Unable to add an address to this account." },
          { status: 403 }
        );
      }

      const countResult = await client.query(
        `SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE "isDefault" = TRUE)::int AS "defaultCount"
         FROM "Address"
         WHERE "userId" = $1`,
        [user.id]
      );

      const total = countResult.rows[0].total as number;
      const defaultCount = countResult.rows[0].defaultCount as number;

      if (total >= MAX_ADDRESSES) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            message:
              "You can save a maximum of 5 addresses. Please delete an existing address before adding another.",
          },
          { status: 409 }
        );
      }

      // The first address becomes the default automatically.
      const shouldBeDefault =
        isDefault || total === 0 || defaultCount === 0;

      if (shouldBeDefault) {
        await client.query(
          `UPDATE "Address"
           SET "isDefault" = FALSE,
               "updatedAt" = NOW()
           WHERE "userId" = $1`,
          [user.id]
        );
      }

      const result = await client.query(
        `INSERT INTO "Address" (
          "fullName",
          "phone",
          "addressLine1",
          "addressLine2",
          "landmark",
          "city",
          "state",
          "postalCode",
          "country",
          "addressType",
          "isDefault",
          "createdAt",
          "updatedAt",
          "userId"
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, NOW(), NOW(), $12
        )
        RETURNING *`,
        [
          fullName,
          phone,
          addressLine1,
          addressLine2 || null,
          landmark || null,
          city,
          state,
          postalCode,
          country,
          addressType,
          shouldBeDefault,
          user.id,
        ]
      );

      await client.query("COMMIT");

      return NextResponse.json(
        {
          success: true,
          message: "Address added successfully.",
          address: result.rows[0],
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
    console.error("Add customer address error:", error);

    return NextResponse.json(
      { message: "Unable to add your address. Please try again later." },
      { status: 500 }
    );
  }
}
