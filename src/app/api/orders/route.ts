
import { NextResponse, connection } from "next/server";
import { randomBytes } from "node:crypto";

import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { CHECKOUT_CONFIG } from "@/config/checkout";

type PaymentMethod = "RAZORPAY" | "COD";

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

class OrderError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string
  ) {
    super(message);
    this.name = "OrderError";
  }
}

function toPaise(value: string | number): number {
  const amount = String(value);

  if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
    throw new OrderError(
      "Invalid monetary amount.",
      400,
      "INVALID_AMOUNT"
    );
  }

  const [whole, fraction = ""] = amount.split(".");
  const paise =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (!Number.isSafeInteger(paise)) {
    throw new OrderError(
      "Monetary amount is too large.",
      400,
      "INVALID_AMOUNT"
    );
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

  try {
    // 1. Authenticate customer
    const user = await getCurrentUser();

    if (!user) {
      throw new OrderError(
        "Please log in to place an order.",
        401,
        "UNAUTHORIZED"
      );
    }

    if (user.role !== "CUSTOMER") {
      throw new OrderError(
        "You are not authorized to place orders.",
        403,
        "FORBIDDEN"
      );
    }

    // 2. Read and validate request
    let body: {
      addressId?: unknown;
      paymentMethod?: unknown;
      items?: unknown;
    };

    try {
      body = await request.json();
    } catch {
      throw new OrderError(
        "Invalid request body.",
        400,
        "INVALID_REQUEST"
      );
    }

    const addressId = Number(body.addressId);

    if (
      !Number.isSafeInteger(addressId) ||
      addressId <= 0
    ) {
      throw new OrderError(
        "Please select a valid delivery address.",
        400,
        "INVALID_ADDRESS"
      );
    }

    const paymentMethod = body.paymentMethod;

    if (
      paymentMethod !== "COD" &&
      paymentMethod !== "RAZORPAY"
    ) {
      throw new OrderError(
        "Invalid payment method.",
        400,
        "INVALID_PAYMENT_METHOD"
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new OrderError(
        "Your cart is empty.",
        400,
        "EMPTY_CART"
      );
    }

    if (body.items.length > 50) {
      throw new OrderError(
        "Too many different products in one order.",
        400,
        "TOO_MANY_ITEMS"
      );
    }

    const items: RequestedItem[] = body.items.map(
      (item: unknown) => {
        if (
          typeof item !== "object" ||
          item === null ||
          !("productId" in item) ||
          !("quantity" in item)
        ) {
          throw new OrderError(
            "Invalid cart item.",
            400,
            "INVALID_ITEM"
          );
        }

        const productId = Number(item.productId);
        const quantity = Number(item.quantity);

        if (
          !Number.isSafeInteger(productId) ||
          productId <= 0 ||
          !Number.isSafeInteger(quantity) ||
          quantity <= 0 ||
          quantity > 100
        ) {
          throw new OrderError(
            "Invalid product or quantity.",
            400,
            "INVALID_ITEM"
          );
        }

        return { productId, quantity };
      }
    );

    const productIds = items.map((item) => item.productId);

    if (new Set(productIds).size !== productIds.length) {
      throw new OrderError(
        "Duplicate products are not allowed.",
        400,
        "DUPLICATE_PRODUCTS"
      );
    }

    // Razorpay integration is not ready yet
    if (paymentMethod === "RAZORPAY") {
      throw new OrderError(
        "Online payment is not available yet. Please select Cash on Delivery.",
        503,
        "RAZORPAY_NOT_CONFIGURED"
      );
    }

    // 3. Start database transaction
    const client = await db.connect();

    let transactionStarted = false;

    try {
      await client.query("BEGIN");
      transactionStarted = true;

      // Recheck customer account status inside the transaction
      const accountStatusResult = await client.query(
        `
          SELECT "status"
          FROM "User"
          WHERE "id" = $1
          FOR SHARE
        `,
        [user.id]
      );

      if (accountStatusResult.rows[0]?.status !== "ACTIVE") {
        throw new OrderError(
          "Your account is currently inactive. Please contact support.",
          403,
          "ACCOUNT_INACTIVE"
        );
      }

      // 4. Verify delivery address belongs to customer
      const addressResult = await client.query(
        `
        SELECT
          "id",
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

      const address = addressResult.rows[0];

      if (!address) {
        throw new OrderError(
          "Selected delivery address was not found.",
          404,
          "ADDRESS_NOT_FOUND"
        );
      }

      // 5. Fetch current product details and prices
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
              pi."sortOrder" ASC
            LIMIT 1
          ) AS "image"
        FROM "Product" p
        INNER JOIN "Category" c
          ON c."id" = p."categoryId"
        WHERE p."id" = ANY($1::int[])
          AND p."isActive" = TRUE
          AND c."isActive" = TRUE
        ORDER BY p."id"
        FOR SHARE OF p, c
        `,
        [productIds]
      );

      if (productResult.rows.length !== items.length) {
        throw new OrderError(
          "One or more products are no longer available.",
          400,
          "PRODUCT_UNAVAILABLE"
        );
      }

      const products = new Map(
        productResult.rows.map((product) => [
          product.id,
          product,
        ])
      );

      // 6. Lock available inventory records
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
            AND "sourceCode" = 'OWN-WAREHOUSE'
            AND "sourceType" = 'OWN'
          ORDER BY "productId"
          FOR UPDATE
          `,
          [productIds]
        );

      const inventory = new Map(
        inventoryResult.rows.map((row) => [
          row.productId,
          row,
        ])
      );

      // 7. Validate stock and calculate subtotal
      let subtotalPaise = 0;

      for (const item of items) {
        const product = products.get(item.productId);
        const stock = inventory.get(item.productId);

        if (!product) {
          throw new OrderError(
            "A product is no longer available.",
            400,
            "PRODUCT_UNAVAILABLE"
          );
        }

        if (!stock) {
          throw new OrderError(
            `${product.name} is out of stock.`,
            400,
            "INSUFFICIENT_STOCK"
          );
        }

        const availableStock =
          stock.quantity - stock.reserved;

        if (availableStock < item.quantity) {
          throw new OrderError(
            `Insufficient stock for ${product.name}. Available quantity: ${Math.max(0, availableStock)}.`,
            409,
            "INSUFFICIENT_STOCK"
          );
        }

        const unitPricePaise = toPaise(product.price);

        subtotalPaise += unitPricePaise * item.quantity;

        if (!Number.isSafeInteger(subtotalPaise)) {
          throw new OrderError(
            "Order total is too large.",
            400,
            "INVALID_TOTAL"
          );
        }
      }

      // 8. Calculate shipping from server configuration
      const subtotal = subtotalPaise / 100;

      const threshold = CHECKOUT_CONFIG.freeShippingThreshold;

      const shippingPaise =
        threshold !== null && subtotal >= threshold
          ? 0
          : toPaise(CHECKOUT_CONFIG.shippingCharge);

      const totalPaise = subtotalPaise + shippingPaise;

      if (!Number.isSafeInteger(totalPaise)) {
        throw new OrderError(
          "Order total is too large.",
          400,
          "INVALID_TOTAL"
        );
      }

      // 9. Create order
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
        $3, 0, $4, 0, $5,
        $6, $7, $8, $9, $10, $11, $12, $13, $14,
        NOW(), NOW()
        )
        RETURNING
        "id",
        "orderNumber",
        "totalAmount"::text AS "totalAmount",
        "createdAt"
        `,
        [
          orderNumber,
          user.id,
          fromPaise(subtotalPaise),
          fromPaise(shippingPaise),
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

      // 10. Reserve stock and create order items
      for (const item of items) {
        const product = products.get(item.productId)!;
        const stock = inventory.get(item.productId)!;

        const unitPricePaise = toPaise(product.price);
        const itemTotalPaise =
          unitPricePaise * item.quantity;

        await client.query(
          `
          UPDATE "Inventory"
          SET
            "reserved" = "reserved" + $1,
            "updatedAt" = NOW()
          WHERE "id" = $2
          `,
          [item.quantity, stock.id]
        );

        await client.query(
          `
          INSERT INTO "OrderItem" (
                "orderId",
                "productId",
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
                $1, $2, $3, $4, $5, $6, $7, $8, 'OWN',
                NOW(), NOW()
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

      // 11. Create COD payment record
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
            VALUES (
            $1, 'COD', $2, 'INR', 'PENDING', 'COD',
            NOW(), NOW()
        )
        `,
        [
          order.id,
          fromPaise(totalPaise),
        ]
      );

      // 12. Commit transaction
      await client.query("COMMIT");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: true,
          message: "Order placed successfully.",
          order: {
            id: order.id,
            orderNumber: order.orderNumber,
            totalAmount: order.totalAmount,
            paymentMethod: "COD",
            status: "PENDING",
            paymentStatus: "PENDING",
            createdAt: order.createdAt,
          },
        },
        { status: 201 }
      );

    } catch (error) {
      if (transactionStarted) {
        await client.query("ROLLBACK");
      }

      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json(
        {
          success: false,
          error: error.code,
          message: error.message,
        },
        { status: error.status }
      );
    }

    console.error("Order creation error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "ORDER_CREATION_FAILED",
        message: "Unable to place your order. Please try again.",
      },
      { status: 500 }
    );
  }
}
