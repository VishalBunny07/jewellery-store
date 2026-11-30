
import { NextResponse, connection } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();

  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { message: "Please sign in to view this order." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { message: "Invalid order ID." },
        { status: 400 }
      );
    }

    const orderResult = await db.query(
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
        o."couponCode",
        o."notes",
        o."createdAt",
        o."updatedAt",
        o."shippingFullName",
        o."shippingAddress1",
        o."shippingAddress2",
        o."shippingLandmark",
        o."shippingCity",
        o."shippingState",
        o."shippingPostalCode",
        o."shippingCountry",
        o."shippingPhone"
      FROM "Order" o
      WHERE o."id" = $1
        AND o."userId" = $2
      LIMIT 1`,
      [id, user.id]
    );

    if (orderResult.rowCount === 0) {
      return NextResponse.json(
        { message: "Order not found." },
        { status: 404 }
      );
    }

    const order = orderResult.rows[0];

    const itemsResult = await db.query(
      `SELECT
        oi."id",
        oi."productId",
        oi."productName",
        oi."productSku",
        oi."productImage",
        oi."quantity",
        oi."unitPrice"::text AS "unitPrice",
        oi."totalPrice"::text AS "totalPrice",
        oi."fulfilmentSource"
      FROM "OrderItem" oi
      WHERE oi."orderId" = $1
      ORDER BY oi."createdAt" ASC`,
      [order.id]
    );

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        items: itemsResult.rows,
      },
    });
  } catch (error) {
    console.error("Fetch order details error:", error);

    return NextResponse.json(
      { message: "Unable to load order details. Please try again later." },
      { status: 500 }
    );
  }
}
