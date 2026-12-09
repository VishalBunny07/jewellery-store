
import { NextResponse, connection } from "next/server";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Please sign in to view your orders." },
        { status: 401 }
      );
    }

    if (user.role !== "CUSTOMER") {
      return NextResponse.json(
        { success: false, message: "You are not authorized to view orders." },
        { status: 403 }
      );
    }

    const result = await db.query(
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
        o."createdAt",
        COUNT(oi."id")::int AS "itemCount"
      FROM "Order" o
      LEFT JOIN "OrderItem" oi
        ON oi."orderId" = o."id"
      WHERE o."userId" = $1
      GROUP BY o."id"
      ORDER BY o."createdAt" DESC
      `,
      [user.id]
    );

    return NextResponse.json({
      success: true,
      orders: result.rows,
    });

  } catch (error) {
    console.error("Fetch customer orders error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load your orders. Please try again.",
      },
      { status: 500 }
    );
  }
}
