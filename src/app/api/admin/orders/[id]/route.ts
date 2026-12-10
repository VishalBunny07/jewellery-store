
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return NextResponse.json(
        { success: false, message: "Invalid order ID." },
        { status: 400 }
      );
    }

    const orderResult = await db.query(
      `
      SELECT
        o."id"::text AS "id",
        o."orderNumber",
        o."status",
        o."paymentStatus",
        o."fulfilmentStatus",
        o."subtotal"::text AS "subtotal",
        o."discountAmount"::text AS "discountAmount",
        o."shippingAmount"::text AS "shippingAmount",
        o."taxAmount"::text AS "taxAmount",
        o."totalAmount"::text AS "totalAmount",
        o."shippingFullName",
        o."shippingPhone",
        o."shippingAddress1",
        o."shippingAddress2",
        o."shippingLandmark",
        o."shippingCity",
        o."shippingState",
        o."shippingPostalCode",
        o."shippingCountry",
        o."createdAt",
        u."name" AS "customerName",
        u."email" AS "customerEmail",
        p."provider" AS "paymentProvider",
        p."method" AS "paymentMethod",
        p."status" AS "recordedPaymentStatus",
        s."provider" AS "shippingProvider",
        s."trackingNumber",
        s."trackingUrl",
        s."shippedAt",
        s."deliveredAt"
      FROM "Order" o
      INNER JOIN "User" u ON u."id" = o."userId"
      LEFT JOIN LATERAL (
        SELECT *
        FROM "Payment"
        WHERE "orderId" = o."id"
        ORDER BY "createdAt" DESC
        LIMIT 1
      ) p ON true
      LEFT JOIN LATERAL (
        SELECT *
        FROM "Shipment"
        WHERE "orderId" = o."id"
        ORDER BY "createdAt" DESC
        LIMIT 1
      ) s ON true
      WHERE o."id" = $1
      `,
      [Number(id)]
    );

    if (orderResult.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Order not found." },
        { status: 404 }
      );
    }

    const itemsResult = await db.query(
      `
      SELECT
        "productName",
        "productSku",
        "productImage",
        "unitPrice"::text AS "unitPrice",
        "quantity",
        "totalPrice"::text AS "totalPrice"
      FROM "OrderItem"
      WHERE "orderId" = $1
      ORDER BY "id" ASC
      `,
      [Number(id)]
    );

    return NextResponse.json({
      success: true,
      order: {
        ...orderResult.rows[0],
        items: itemsResult.rows,
      },
    });
  } catch (error) {
    console.error("Admin order details error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load order details." },
      { status: 500 }
    );
  }
}
