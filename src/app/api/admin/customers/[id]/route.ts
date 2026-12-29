import { NextResponse } from "next/server";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: Request,
  { params }: RouteParams
) {
  await connection();

  try {
    const currentUser = await getCurrentUser();

    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const customerId = Number(id);

    if (!Number.isInteger(customerId) || customerId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid customer ID" },
        { status: 400 }
      );
    }

    // Fetch customer profile
    const customerResult = await db.query(
      `
      SELECT
        u."id"::text AS "id",
        u."name",
        u."email",
        u."phone",
        u."status",
        u."emailVerified",
        u."phoneVerified",
        u."createdAt",
        u."updatedAt"
      FROM "User" u
      WHERE u."id" = $1
        AND u."role" = 'CUSTOMER'
      LIMIT 1
      `,
      [customerId]
    );

    if (customerResult.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Customer not found" },
        { status: 404 }
      );
    }

    const customer = customerResult.rows[0];

    // Fetch saved addresses
    const addressesResult = await db.query(
      `
      SELECT
        a."id"::text AS "id",
        a."fullName",
        a."phone",
        a."addressLine1",
        a."addressLine2",
        a."landmark",
        a."city",
        a."state",
        a."postalCode",
        a."country",
        a."addressType",
        a."isDefault",
        a."createdAt"
      FROM "Address" a
      WHERE a."userId" = $1
      ORDER BY a."isDefault" DESC, a."createdAt" DESC
      `,
      [customerId]
    );

    // Fetch complete order history
    const ordersResult = await db.query(
      `
      SELECT
        o."id"::text AS "id",
        o."orderNumber",
        o."status",
        o."paymentStatus",
        o."fulfilmentStatus",
        o."subtotal",
        o."discountAmount",
        o."shippingAmount",
        o."taxAmount",
        o."totalAmount",
        o."couponCode",
        o."createdAt",
        o."updatedAt"
      FROM "Order" o
      WHERE o."userId" = $1
      ORDER BY o."createdAt" DESC
      `,
      [customerId]
    );

    const orders = ordersResult.rows;

    // Fetch items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const itemsResult = await db.query(
          `
          SELECT
            oi."id"::text AS "id",
            oi."productName",
            oi."productSku",
            oi."productImage",
            oi."unitPrice",
            oi."quantity",
            oi."totalPrice"
          FROM "OrderItem" oi
          WHERE oi."orderId" = $1
          ORDER BY oi."id" ASC
          `,
          [Number(order.id)]
        );

        return {
          ...order,
          items: itemsResult.rows,
        };
      })
    );

    return NextResponse.json({
      success: true,
      customer: {
        ...customer,
        addresses: addressesResult.rows,
        orders: ordersWithItems,
      },
    });
  } catch (error) {
    console.error("Admin customer details API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch customer details",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteParams
) {
  await connection();

  try {
    const currentUser = await getCurrentUser();

    if (!currentUser || currentUser.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const customerId = Number(id);

    if (!Number.isInteger(customerId) || customerId <= 0) {
      return NextResponse.json(
        { success: false, message: "Invalid customer ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const status = body.status;

    if (!["ACTIVE", "INACTIVE"].includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid customer status" },
        { status: 400 }
      );
    }

    const result = await db.query(
      `
      UPDATE "User"
      SET
        "status" = $1,
        "updatedAt" = NOW()
      WHERE "id" = $2
        AND "role" = 'CUSTOMER'
      RETURNING "id"::text AS "id", "status"
      `,
      [status, customerId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Customer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Customer ${status === "INACTIVE" ? "deactivated" : "activated"} successfully`,
      customer: result.rows[0],
    });
  } catch (error) {
    console.error("Admin customer status update error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update customer status",
      },
      { status: 500 }
    );
  }
}
