
import { NextResponse, connection } from "next/server";
import type { PoolClient, QueryResultRow } from "pg";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";

type AdminOrderRouteContext = {
  params: Promise<{ id: string }>;
};

type OrderRow = QueryResultRow & {
  id: number;
  orderNumber: string;
  status: string;
};

type OrderItemRow = QueryResultRow & {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  fulfilmentSource: string;
};

type InventoryRow = QueryResultRow & {
  id: number;
  productId: number;
  quantity: number;
  reserved: number;
};

type PatchBody = {
  status?: string;
  shippingProvider?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  notes?: string;
};

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
}

async function getAdminUser() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: errorResponse("Authentication required.", 401),
    };
  }

  if (user.role !== "ADMIN") {
    return {
      user: null,
      response: errorResponse("Admin access required.", 403),
    };
  }

  return { user, response: null };
}

async function rollbackSafely(client: PoolClient) {
  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error("Order transaction rollback error:", error);
  }
}

// GET: Load order details
export async function GET(
  _request: Request,
  { params }: AdminOrderRouteContext
) {
  await connection();

  try {
    const auth = await getAdminUser();

    if (auth.response) {
      return auth.response;
    }

    const { id } = await params;

    if (!/^\d+$/.test(id) || Number(id) < 1) {
      return errorResponse("Invalid order ID.", 400);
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
      return errorResponse("Order not found.", 404);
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

    return errorResponse(
      "Unable to load order details.",
      500
    );
  }
}

// PATCH: Update order status
export async function PATCH(
  request: Request,
  { params }: AdminOrderRouteContext
) {
  await connection();

  const auth = await getAdminUser();

  if (auth.response || !auth.user) {
    return auth.response;
  }

  const { id } = await params;

  if (!/^\d+$/.test(id) || Number(id) < 1) {
    return errorResponse("Invalid order ID.", 400);
  }

  let body: PatchBody;

  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid request body.", 400);
  }

  const newStatus = body.status?.trim().toUpperCase();

  if (
    !newStatus ||
    !Object.prototype.hasOwnProperty.call(
      ALLOWED_TRANSITIONS,
      newStatus
    )
  ) {
    return errorResponse("Invalid order status.", 400);
  }

  const shippingProvider =
    body.shippingProvider?.trim() || "";

  const trackingNumber =
    body.trackingNumber?.trim() || "";

  const trackingUrl =
    body.trackingUrl?.trim() || "";

  const notes = body.notes?.trim() || null;

  if (newStatus === "SHIPPED") {
    if (!shippingProvider) {
      return errorResponse(
        "Shipping provider is required.",
        400
      );
    }

    if (
      shippingProvider !== "SELF_DELIVERY" &&
      !trackingNumber
    ) {
      return errorResponse(
        "Tracking number is required for courier shipments.",
        400
      );
    }

    if (trackingUrl) {
      try {
        const parsedUrl = new URL(trackingUrl);

        if (
          parsedUrl.protocol !== "http:" &&
          parsedUrl.protocol !== "https:"
        ) {
          return errorResponse(
            "Tracking URL must use HTTP or HTTPS.",
            400
          );
        }
      } catch {
        return errorResponse("Invalid tracking URL.", 400);
      }
    }
  }

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the order to prevent simultaneous status updates.
    const orderResult = await client.query<OrderRow>(
      `
      SELECT
        "id",
        "orderNumber",
        "status"
      FROM "Order"
      WHERE "id" = $1
      FOR UPDATE
      `,
      [Number(id)]
    );

    if (orderResult.rows.length === 0) {
      await rollbackSafely(client);
      transactionStarted = false;

      return errorResponse("Order not found.", 404);
    }

    const order = orderResult.rows[0];
    const currentStatus = order.status;

    const allowedNextStatuses =
      ALLOWED_TRANSITIONS[currentStatus] ?? [];

    if (!allowedNextStatuses.includes(newStatus)) {
      await rollbackSafely(client);
      transactionStarted = false;

      return errorResponse(
        `Cannot change order status from ${currentStatus} to ${newStatus}.`,
        409
      );
    }

    // Load order items.
    const itemsResult = await client.query<OrderItemRow>(
      `
      SELECT
        "id",
        "productId",
        "productName",
        "quantity",
        "fulfilmentSource"
      FROM "OrderItem"
      WHERE "orderId" = $1
      ORDER BY "productId" ASC, "id" ASC
      `,
      [order.id]
    );

    const ownItems = itemsResult.rows.filter(
      (item) => item.fulfilmentSource === "OWN"
    );

    // Cancellation: release reserved stock only.
    if (newStatus === "CANCELLED") {
      const inventoryResult =
        await client.query<InventoryRow>(
          `
          SELECT
            i."id",
            i."productId",
            i."quantity",
            i."reserved"
          FROM "Inventory" i
          INNER JOIN "OrderItem" oi
            ON oi."productId" = i."productId"
          WHERE
            oi."orderId" = $1
            AND oi."fulfilmentSource" = 'OWN'
            AND i."sourceCode" = 'OWN-WAREHOUSE'
          ORDER BY i."productId" ASC, i."id" ASC
          FOR UPDATE OF i
          `,
          [order.id]
        );

      const inventoryByProduct = new Map<number, InventoryRow>(
        inventoryResult.rows.map((row) => [
          row.productId,
          row,
        ])
      );

      for (const item of ownItems) {
        const inventory = inventoryByProduct.get(
          item.productId
        );

        if (!inventory || inventory.reserved < item.quantity) {
          throw new Error(
            `Unable to release reserved stock for ${item.productName}.`
          );
        }

        const updateResult = await client.query(
          `
          UPDATE "Inventory"
          SET "reserved" = "reserved" - $1
          WHERE
            "id" = $2
            AND "reserved" >= $1
          `,
          [item.quantity, inventory.id]
        );

        if (updateResult.rowCount !== 1) {
          throw new Error(
            `Stock reservation update failed for ${item.productName}.`
          );
        }
      }
    }

    // Shipping: deduct physical stock and reserved stock.
    if (newStatus === "SHIPPED") {
      const inventoryResult =
        await client.query<InventoryRow>(
          `
          SELECT
            i."id",
            i."productId",
            i."quantity",
            i."reserved"
          FROM "Inventory" i
          INNER JOIN "OrderItem" oi
            ON oi."productId" = i."productId"
          WHERE
            oi."orderId" = $1
            AND oi."fulfilmentSource" = 'OWN'
            AND i."sourceCode" = 'OWN-WAREHOUSE'
          ORDER BY i."productId" ASC, i."id" ASC
          FOR UPDATE OF i
          `,
          [order.id]
        );

      const inventoryByProduct = new Map<number, InventoryRow>(
        inventoryResult.rows.map((row) => [
          row.productId,
          row,
        ])
      );

      for (const item of ownItems) {
        const inventory = inventoryByProduct.get(
          item.productId
        );

        if (
          !inventory ||
          inventory.quantity < item.quantity ||
          inventory.reserved < item.quantity
        ) {
          throw new Error(
            `Insufficient stock or reservation for ${item.productName}.`
          );
        }

        const updateResult = await client.query(
          `
          UPDATE "Inventory"
          SET
            "quantity" = "quantity" - $1,
            "reserved" = "reserved" - $1
          WHERE
            "id" = $2
            AND "quantity" >= $1
            AND "reserved" >= $1
          `,
          [item.quantity, inventory.id]
        );

        if (updateResult.rowCount !== 1) {
          throw new Error(
            `Inventory update failed for ${item.productName}.`
          );
        }

        await client.query(`
          INSERT INTO "StockMovement" (
            "inventoryId",
            "movementType",
            "quantity",
            "reference",
            "notes",
            "createdAt"
          )
          VALUES ($1, $2, $3, $4, $5, NOW())
          `,
          [
            inventory.id,
            "ORDER_SHIPPED",
            item.quantity,
            order.orderNumber,
            notes,
          ]
        );
      }

      // Create shipment record.
      const shipmentResult = await client.query(
        `
        INSERT INTO "Shipment" (
          "orderId",
          "fulfilmentType",
          "provider",
          "trackingNumber",
          "trackingUrl",
          "status",
          "shippedAt",
          "notes",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1,
          'OWN',
          $2,
          $3,
          $4,
          'SHIPPED',
          NOW(),
          $5,
          NOW(),
          NOW()
        )
        RETURNING "id"
        `,
        [
          order.id,
          shippingProvider,
          trackingNumber || null,
          trackingUrl || null,
          notes,
        ]
      );

      const shipmentId = shipmentResult.rows[0].id;

      await client.query(
        `
        UPDATE "OrderItem"
        SET "shipmentId" = $1
        WHERE "orderId" = $2
          AND "fulfilmentSource" = 'OWN'
        `,
        [shipmentId, order.id]
      );

      await client.query(
        `
        UPDATE "Order"
        SET
          "status" = $1,
          "fulfilmentStatus" = 'FULFILLED',
          "updatedAt" = NOW()
        WHERE "id" = $2
        `,
        [newStatus, order.id]
      );
    } else if (newStatus === "DELIVERED") {
      // Update the latest shipment.
      const shipmentResult = await client.query(
        `
        SELECT "id"
        FROM "Shipment"
        WHERE "orderId" = $1
        ORDER BY "createdAt" DESC
        LIMIT 1
        FOR UPDATE
        `,
        [order.id]
      );

      if (shipmentResult.rows.length === 0) {
        throw new Error(
          "Shipment record not found for this order."
        );
      }

      await client.query(
        `
        UPDATE "Shipment"
        SET
          "status" = 'DELIVERED',
          "deliveredAt" = NOW(),
          "updatedAt" = NOW()
        WHERE "id" = $1
        `,
        [shipmentResult.rows[0].id]
      );

      await client.query(
        `
        UPDATE "Order"
        SET
          "status" = $1,
          "fulfilmentStatus" = 'FULFILLED',
          "updatedAt" = NOW()
        WHERE "id" = $2
        `,
        [newStatus, order.id]
      );
    } else {
      // CONFIRMED, PROCESSING and CANCELLED.
      // Payment status is deliberately not modified.
      await client.query(
        `
        UPDATE "Order"
        SET
          "status" = $1,
          "updatedAt" = NOW()
        WHERE "id" = $2
        `,
        [newStatus, order.id]
      );
    }

    // Record admin activity.
    await client.query(
      `
      INSERT INTO "AdminActivity" (
        "userId",
        "action",
        "entityType",
        "entityId",
        "description",
        "createdAt"
      )
      VALUES ($1, $2, $3, $4, $5, NOW())
      `,
      [
        auth.user.id,
        "ORDER_STATUS_UPDATED",
        "ORDER",
        order.id,
        `Order ${order.orderNumber} status changed from ${currentStatus} to ${newStatus}.`,
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: `Order status updated to ${newStatus}.`,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        previousStatus: currentStatus,
        status: newStatus,
      },
    });
  } catch (error) {
    if (transactionStarted) {
      await rollbackSafely(client);
    }

    console.error("Admin order status update error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to update order status.";

    return errorResponse(message, 500);
  } finally {
    client.release();
  }
}

// import { NextResponse, connection } from "next/server";
// import { db } from "@/lib/db";
// import { getCurrentUser } from "@/lib/auth/session";

// type RouteContext = {
//   params: Promise<{ id: string }>;
// };

// export async function GET(
//   _request: Request,
//   { params }: RouteContext
// ) {
//   await connection();

//   try {
//     const user = await getCurrentUser();

//     if (!user) {
//       return NextResponse.json(
//         { success: false, message: "Authentication required." },
//         { status: 401 }
//       );
//     }

//     if (user.role !== "ADMIN") {
//       return NextResponse.json(
//         { success: false, message: "Admin access required." },
//         { status: 403 }
//       );
//     }

//     const { id } = await params;

//     if (!/^\d+$/.test(id) || Number(id) < 1) {
//       return NextResponse.json(
//         { success: false, message: "Invalid order ID." },
//         { status: 400 }
//       );
//     }

//     const orderResult = await db.query(
//       `
//       SELECT
//         o."id"::text AS "id",
//         o."orderNumber",
//         o."status",
//         o."paymentStatus",
//         o."fulfilmentStatus",
//         o."subtotal"::text AS "subtotal",
//         o."discountAmount"::text AS "discountAmount",
//         o."shippingAmount"::text AS "shippingAmount",
//         o."taxAmount"::text AS "taxAmount",
//         o."totalAmount"::text AS "totalAmount",
//         o."shippingFullName",
//         o."shippingPhone",
//         o."shippingAddress1",
//         o."shippingAddress2",
//         o."shippingLandmark",
//         o."shippingCity",
//         o."shippingState",
//         o."shippingPostalCode",
//         o."shippingCountry",
//         o."createdAt",
//         u."name" AS "customerName",
//         u."email" AS "customerEmail",
//         p."provider" AS "paymentProvider",
//         p."method" AS "paymentMethod",
//         p."status" AS "recordedPaymentStatus",
//         s."provider" AS "shippingProvider",
//         s."trackingNumber",
//         s."trackingUrl",
//         s."shippedAt",
//         s."deliveredAt"
//       FROM "Order" o
//       INNER JOIN "User" u ON u."id" = o."userId"
//       LEFT JOIN LATERAL (
//         SELECT *
//         FROM "Payment"
//         WHERE "orderId" = o."id"
//         ORDER BY "createdAt" DESC
//         LIMIT 1
//       ) p ON true
//       LEFT JOIN LATERAL (
//         SELECT *
//         FROM "Shipment"
//         WHERE "orderId" = o."id"
//         ORDER BY "createdAt" DESC
//         LIMIT 1
//       ) s ON true
//       WHERE o."id" = $1
//       `,
//       [Number(id)]
//     );

//     if (orderResult.rows.length === 0) {
//       return NextResponse.json(
//         { success: false, message: "Order not found." },
//         { status: 404 }
//       );
//     }

//     const itemsResult = await db.query(
//       `
//       SELECT
//         "productName",
//         "productSku",
//         "productImage",
//         "unitPrice"::text AS "unitPrice",
//         "quantity",
//         "totalPrice"::text AS "totalPrice"
//       FROM "OrderItem"
//       WHERE "orderId" = $1
//       ORDER BY "id" ASC
//       `,
//       [Number(id)]
//     );

//     return NextResponse.json({
//       success: true,
//       order: {
//         ...orderResult.rows[0],
//         items: itemsResult.rows,
//       },
//     });
//   } catch (error) {
//     console.error("Admin order details error:", error);

//     return NextResponse.json(
//       { success: false, message: "Unable to load order details." },
//       { status: 500 }
//     );
//   }
// }
