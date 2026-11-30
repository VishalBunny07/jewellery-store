
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET() {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to view your orders." },
        { status: 401 }
      );
    }

    const result = await db.query(
      `SELECT
        o."id",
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
        (
          SELECT COUNT(*)::int
          FROM "OrderItem" oi
          WHERE oi."orderId" = o."id"
        ) AS "itemCount"
      FROM "Order" o
      WHERE o."userId" = $1
      ORDER BY o."createdAt" DESC`,
      [user.id]
    );

    return NextResponse.json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Fetch customer orders error:", error);

    return NextResponse.json(
      { message: "Unable to load your orders. Please try again later." },
      { status: 500 }
    );
  }
}
