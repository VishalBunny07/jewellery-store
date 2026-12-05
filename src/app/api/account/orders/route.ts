
import { NextResponse, connection } from "next/server";
import { randomBytes } from "node:crypto";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { CHECKOUT_CONFIG } from "@/config/checkout";


interface RequestedItem {
  productId: number;
  quantity: number;
}

interface ProductRow {
  id: number;
  name: string;
  sku: string;
  price: string;
  image: string | null;
}

interface InventoryRow {
  id: number;
  productId: number;
  quantity: number;
  reserved: number;
}

function toPaise(value: string | number): number {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Invalid monetary amount.");
  }

  const paise = Math.round(amount * 100);

  if (!Number.isSafeInteger(paise)) {
    throw new Error("Monetary amount is too large.");
  }

  return paise;
}

function fromPaise(paise: number): string {
  return `${Math.floor(paise / 100)}.${String(
    paise % 100
  ).padStart(2, "0")}`;
}

function generateOrderNumber(): string {
  return `SGJ-${Date.now()}-${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

export async function POST(request: Request) {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { message: "Please sign in before placing an order." },
      { status: 401 }
    );
  }

  if (user.role !== "CUSTOMER") {
    return NextResponse.json(
      { message: "You are not authorized to place orders." },
      { status: 403 }
    );
  }

  let body: {
    addressId?: unknown;
    items?: unknown;
    paymentMethod?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid request body." },
      { status: 400 }
    );
  }

  const addressId = body.addressId;

  if (
    typeof addressId !== "number" ||
    !Number.isSafeInteger(addressId) ||
    addressId <= 0
  ) {
    return NextResponse.json(
      { message: "Please select a valid delivery address." },
      { status: 400 }
    );
  }

  const paymentMethod = body.paymentMethod;

  if (
    paymentMethod !== "COD" &&
    paymentMethod !== "RAZORPAY"
  ) {
    return NextResponse.json(
      { message: "Please select a valid payment method." },
      { status: 400 }
    );
  }

  // Razorpay is intentionally disabled until merchant
  // credentials and payment verification are configured.
  if (paymentMethod === "RAZORPAY") {
    return NextResponse.json(
      {
        message:
          "Online payment is not configured yet. Please select Cash on Delivery.",
        code: "RAZORPAY_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { message: "Your cart is empty." },
      { status: 400 }
    );
  }

  if (body.items.length > 50) {
    return NextResponse.json(
      { message: "Too many different products in your cart." },
      { status: 400 }
    );
  }

  const items: RequestedItem[] = [];
  const seenProductIds = new Set<number>();

  for (const item of body.items) {
    if (
      !item ||
      typeof item !== "object" ||
      !Number.isSafeInteger(item.productId) ||
      item.productId <= 0 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 100
    ) {
      return NextResponse.json(
        { message: "Your cart contains an invalid product or quantity." },
        { status: 400 }
      );
    }

    if (seenProductIds.has(item.productId)) {
      return NextResponse.json(
        { message: "Duplicate products were found in your cart." },
        { status: 400 }
      );
    }

    seenProductIds.add(item.productId);

    items.push({
      productId: item.productId,
      quantity: item.quantity,
    });
  }

  const sortedProductIds = items
    .map((item) => item.productId)
    .sort((a, b) => a - b);

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    // 1. Verify that the delivery address belongs to this customer.
    const addressResult = await client.query(
      `
        SELECT
          "id",
          "userId",
          "fullName",
          "phone",
          "addressLine1",
          "addressLine2",
          "landmark",
          "city",
          "state",
          "postalCode",
          "country"
        FROM "Address"
        WHERE "id" = $1
          AND "userId" = $2
        FOR SHARE
      `,
      [addressId, user.id]
    );

    if (addressResult.rowCount !== 1) {
      throw new Error("ADDRESS_NOT_FOUND");
    }

    const address = addressResult.rows[0];

    // 2. Fetch current active products and database prices.
    const productResult = await client.query<ProductRow>(
      `
        SELECT
          p."id",
          p."name",
          p."sku",
          p."price"::text AS "price",
          (
            SELECT pi."imageUrl"
            FROM "ProductImage" pi
            WHERE pi."productId" = p."id"
            ORDER BY
              pi."isPrimary" DESC,
              pi."sortOrder" ASC,
              pi."id" ASC
            LIMIT 1
          ) AS "image"
        FROM "Product" p
        INNER JOIN "Category" c
          ON c."id" = p."categoryId"
        WHERE p."id" = ANY($1::int[])
          AND p."isActive" = true
          AND c."isActive" = true
        ORDER BY p."id" ASC
        FOR SHARE OF p, c
      `,
      [sortedProductIds]
    );

    if (productResult.rows.length !== items.length) {
      throw new Error("PRODUCT_UNAVAILABLE");
    }

    const products = new Map(
      productResult.rows.map((product) => [
        product.id,
        product,
      ])
    );

    // 3. Lock the existing OWN-WAREHOUSE inventory rows.
    const inventoryResult =
      await client.query<InventoryRow>(
        `
          SELECT
            "id",
            "productId",
            "quantity",
            "reserved"
          FROM "Inventory"
          WHERE "productId" = ANY($1::int[])
            AND "sourceType" = 'OWN'
            AND "sourceCode" = 'OWN-WAREHOUSE'
          ORDER BY "productId" ASC, "id" ASC
          FOR UPDATE
        `,
        [sortedProductIds]
      );

    const inventory = new Map(
      inventoryResult.rows.map((row) => [
        row.productId,
        row,
      ])
    );

    // 4. Validate stock and calculate the subtotal.
    let subtotalPaise = 0;

    for (const item of items) {
      const product = products.get(item.productId);
      const stock = inventory.get(item.productId);

      if (!product || !stock) {
        throw new Error("PRODUCT_UNAVAILABLE");
      }

      const available = stock.quantity - stock.reserved;

      if (available < item.quantity) {
        throw new Error(
          `INSUFFICIENT_STOCK:${product.name}`
        );
      }

      subtotalPaise +=
        toPaise(product.price) * item.quantity;
    }

    // 5. Calculate shipping using the shared configuration.
    const shippingThreshold =
      CHECKOUT_CONFIG.freeShippingThreshold;

    const configuredShipping = toPaise(
      CHECKOUT_CONFIG.shippingCharge
    );

    const shippingPaise =
      shippingThreshold !== null &&
      subtotalPaise >= toPaise(shippingThreshold)
        ? 0
        : configuredShipping;

    // No unconfigured tax or discount is added.
    const discountPaise = 0;
    const taxPaise = 0;

    const totalPaise =
      subtotalPaise +
      shippingPaise -
      discountPaise +
      taxPaise;

    if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) {
      throw new Error("INVALID_ORDER_TOTAL");
    }

    // 6. Create the order.
    const orderNumber = generateOrderNumber();

    const orderResult = await client.query(
      `
        INSERT INTO "Order" (
          "orderNumber",
          "userId",
          "status",
          "paymentStatus",
          "fulfilmentStatus",
          "subtotal",
          "discountAmount",
          "shippingAmount",
          "taxAmount",
          "totalAmount",
          "shippingFullName",
          "shippingPhone",
          "shippingAddress1",
          "shippingAddress2",
          "shippingLandmark",
          "shippingCity",
          "shippingState",
          "shippingPostalCode",
          "shippingCountry",
          "createdAt",
          "updatedAt"
        )
        VALUES (
          $1, $2, 'PENDING', 'PENDING', 'UNFULFILLED',
          $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16, NOW(), NOW()
        )
        RETURNING "id", "orderNumber"
      `,
      [
        orderNumber,
        user.id,
        fromPaise(subtotalPaise),
        fromPaise(discountPaise),
        fromPaise(shippingPaise),
        fromPaise(taxPaise),
        fromPaise(totalPaise),
        address.fullName,
        address.phone,
        address.addressLine1,
        address.addressLine2,
        address.landmark,
        address.city,
        address.state,
        address.postalCode,
        address.country,
      ]
    );

    const order = orderResult.rows[0];

    // 7. Reserve inventory and create order items.
    for (const item of items) {
      const product = products.get(item.productId)!;
      const stock = inventory.get(item.productId)!;

      const unitPricePaise = toPaise(product.price);
      const itemTotalPaise =
        unitPricePaise * item.quantity;

      const reserveResult = await client.query(
        `
          UPDATE "Inventory"
          SET
            "reserved" = "reserved" + $1,
            "updatedAt" = NOW()
          WHERE "id" = $2
            AND "quantity" - "reserved" >= $1
          RETURNING "id"
        `,
        [item.quantity, stock.id]
      );

      if (reserveResult.rowCount !== 1) {
        throw new Error(
          `INSUFFICIENT_STOCK:${product.name}`
        );
      }

      await client.query(
        `
          INSERT INTO "OrderItem" (
            "orderId",
            "productId",
            "supplierId",
            "shipmentId",
            "productName",
            "productSku",
            "productImage",
            "unitPrice",
            "quantity",
            "totalPrice",
            "fulfilmentSource",
            "createdAt",
            "updatedAt"
          )
          VALUES (
            $1, $2, NULL, NULL, $3, $4, $5,
            $6, $7, $8, 'OWN', NOW(), NOW()
          )
        `,
        [
          order.id,
          product.id,
          product.name,
          product.sku,
          product.image,
          fromPaise(unitPricePaise),
          item.quantity,
          fromPaise(itemTotalPaise),
        ]
      );
    }

    // 8. Create a pending COD payment record.
    await client.query(
      `
        INSERT INTO "Payment" (
          "orderId",
          "provider",
          "amount",
          "currency",
          "status",
          "method",
          "createdAt",
          "updatedAt"
        )
        VALUES ($1, 'COD', $2, 'INR', 'PENDING', 'COD', NOW(), NOW())
      `,
      [order.id, fromPaise(totalPaise)]
    );

    // 9. Commit the complete order transaction.
    await client.query("COMMIT");

    return NextResponse.json(
      {
        success: true,
        message: "Your order has been placed successfully.",
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          subtotal: fromPaise(subtotalPaise),
          shippingAmount: fromPaise(shippingPaise),
          discountAmount: fromPaise(discountPaise),
          taxAmount: fromPaise(taxPaise),
          totalAmount: fromPaise(totalPaise),
          paymentMethod: "COD",
          paymentStatus: "PENDING",
          status: "PENDING",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    await client.query("ROLLBACK");

    if (error instanceof Error) {
      if (error.message === "ADDRESS_NOT_FOUND") {
        return NextResponse.json(
          { message: "The selected delivery address was not found." },
          { status: 404 }
        );
      }

      if (error.message === "PRODUCT_UNAVAILABLE") {
        return NextResponse.json(
          { message: "One or more products are unavailable." },
          { status: 409 }
        );
      }

      if (error.message.startsWith("INSUFFICIENT_STOCK:")) {
        const productName = error.message.split(":")[1];

        return NextResponse.json(
          {
            message: `Insufficient stock for ${productName}. Please update your cart.`,
          },
          { status: 409 }
        );
      }

      if (error.message === "INVALID_ORDER_TOTAL") {
        return NextResponse.json(
          { message: "Unable to calculate your order total." },
          { status: 400 }
        );
      }
    }

    console.error("Create order error:", error);

    return NextResponse.json(
      { message: "Unable to place your order. Please try again." },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
