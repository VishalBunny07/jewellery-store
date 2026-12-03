
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

const ADDRESS_TYPES = ["HOME", "WORK", "OTHER"] as const;

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  await connection();

  let client;

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to update your address." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const addressId = Number(id);

    if (!Number.isSafeInteger(addressId) || addressId <= 0) {
      return NextResponse.json(
        { message: "Invalid address ID." },
        { status: 400 }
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

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { message: "Invalid request body." },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;

    if (
      data.isDefault !== undefined &&
      typeof data.isDefault !== "boolean"
    ) {
      return NextResponse.json(
        { message: "Invalid default address selection." },
        { status: 400 }
      );
    }

    client = await db.connect();
    await client.query("BEGIN");

    // Serialize address changes for this customer.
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
        { message: "Unable to update this address." },
        { status: 403 }
      );
    }

    const existingResult = await client.query(
      `SELECT *
       FROM "Address"
       WHERE "id" = $1 AND "userId" = $2
       FOR UPDATE`,
      [addressId, user.id]
    );

    if (existingResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { message: "Address not found." },
        { status: 404 }
      );
    }

    const existing = existingResult.rows[0];

    // Allow partial updates while preserving omitted fields.
    const getText = (key: string, current: unknown): string => {
    if (data[key] === undefined) {
        return typeof current === "string" ? current : "";
    }

    if (data[key] === null) return "";

    return typeof data[key] === "string"
        ? data[key].trim()
        : "";
    };

    const fullName = getText("fullName", existing.fullName);
    const phone = getText("phone", existing.phone);
    const addressLine1 = getText(
      "addressLine1",
      existing.addressLine1
    );
    const addressLine2 = getText(
      "addressLine2",
      existing.addressLine2
    );
    const landmark = getText("landmark", existing.landmark);
    const city = getText("city", existing.city);
    const state = getText("state", existing.state);
    const postalCode = getText("postalCode", existing.postalCode);
    const country = getText("country", existing.country);

    const addressType =
      data.addressType === undefined
        ? existing.addressType
        : typeof data.addressType === "string"
          ? data.addressType.toUpperCase()
          : "";

    if (fullName.length < 2 || fullName.length > 80) {
      await client.query("ROLLBACK");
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
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Please enter a valid phone number." },
        { status: 400 }
      );
    }

    if (!addressLine1 || addressLine1.length > 200) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Address line 1 is required and must not exceed 200 characters." },
        { status: 400 }
      );
    }

    if (addressLine2.length > 200 || landmark.length > 150) {
      await client.query("ROLLBACK");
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
      await client.query("ROLLBACK");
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
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Please enter a valid postal code." },
        { status: 400 }
      );
    }

    if (country.length < 2 || country.length > 80) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Please enter a valid country." },
        { status: 400 }
      );
    }

    if (!(ADDRESS_TYPES as readonly string[]).includes(addressType)) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { message: "Please select Home, Work, or Other as the address type." },
        { status: 400 }
      );
    }

    const isDefault =
      data.isDefault === undefined
        ? existing.isDefault
        : data.isDefault;

    if (isDefault) {
      await client.query(
        `UPDATE "Address"
         SET "isDefault" = FALSE,
             "updatedAt" = NOW()
         WHERE "userId" = $1 AND "id" <> $2`,
        [user.id, addressId]
      );
    }

    const result = await client.query(
      `UPDATE "Address"
       SET
         "fullName" = $1,
         "phone" = $2,
         "addressLine1" = $3,
         "addressLine2" = $4,
         "landmark" = $5,
         "city" = $6,
         "state" = $7,
         "postalCode" = $8,
         "country" = $9,
         "addressType" = $10,
         "isDefault" = $11,
         "updatedAt" = NOW()
       WHERE "id" = $12 AND "userId" = $13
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
        isDefault,
        addressId,
        user.id,
      ]
    );

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Address updated successfully.",
      address: result.rows[0],
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Update customer address error:", error);

    return NextResponse.json(
      { message: "Unable to update your address. Please try again later." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext
) {
  await connection();

  let client;

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to delete your address." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const addressId = Number(id);

    if (!Number.isSafeInteger(addressId) || addressId <= 0) {
      return NextResponse.json(
        { message: "Invalid address ID." },
        { status: 400 }
      );
    }

    client = await db.connect();
    await client.query("BEGIN");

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
        { message: "Unable to delete this address." },
        { status: 403 }
      );
    }

    const result = await client.query(
      `DELETE FROM "Address"
       WHERE "id" = $1 AND "userId" = $2
       RETURNING "id", "isDefault"`,
      [addressId, user.id]
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { message: "Address not found." },
        { status: 404 }
      );
    }

    const deletedAddress = result.rows[0];

    let newDefaultAddress = null;

    if (deletedAddress.isDefault) {
      const replacement = await client.query(
        `SELECT "id"
         FROM "Address"
         WHERE "userId" = $1
         ORDER BY "createdAt" DESC, "id" DESC
         LIMIT 1`,
        [user.id]
      );

      if (replacement.rows.length > 0) {
        const updated = await client.query(
          `UPDATE "Address"
           SET "isDefault" = TRUE,
               "updatedAt" = NOW()
           WHERE "id" = $1 AND "userId" = $2
           RETURNING "id"`,
          [replacement.rows[0].id, user.id]
        );

        newDefaultAddress = updated.rows[0];
      }
    }

    await client.query("COMMIT");

    return NextResponse.json({
      success: true,
      message: "Address deleted successfully.",
      newDefaultAddress,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Delete customer address error:", error);

    return NextResponse.json(
      { message: "Unable to delete your address. Please try again later." },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
