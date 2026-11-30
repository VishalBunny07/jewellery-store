
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  productImage: string | null;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  fulfilmentSource: string | null;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  subtotal: string;
  discountAmount: string;
  shippingAmount: string;
  taxAmount: string;
  totalAmount: string;
  couponCode: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  shippingFullName: string;
  shippingAddress1: string;
  shippingAddress2: string | null;
  shippingLandmark: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingPhone: string;
  items: OrderItem[];
};

function formatPrice(amount: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

function formatStatus(status: string) {
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatusStyle(status: string) {
  const value = status.toUpperCase();

  if (["DELIVERED", "COMPLETED", "PAID"].includes(value)) {
    return "bg-green-50 text-green-700";
  }

  if (["CANCELLED", "FAILED", "REFUNDED"].includes(value)) {
    return "bg-red-50 text-red-700";
  }

  return "bg-amber-50 text-amber-700";
}

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOrder() {
      try {
        const response = await fetch(
          `/api/account/orders/${encodeURIComponent(orderId)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load order details.");
        }

        if (active) {
          setOrder(data.order);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (orderId) {
      fetchOrder();
    }

    return () => {
      active = false;
    };
  }, [orderId]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-48 animate-pulse bg-[#F1ECE5]" />
        <div className="h-40 animate-pulse border border-border bg-white" />
        <div className="h-64 animate-pulse border border-border bg-white" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="border border-border bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-2xl text-primary">
          Unable to Find Order
        </h2>

        <p className="mt-3 text-sm text-muted">
          {error || "The requested order could not be found."}
        </p>

        <button
          onClick={() => router.push("/account/orders")}
          className="mt-7 bg-primary px-7 py-3 text-xs tracking-wider text-white hover:bg-primary-dark"
        >
          BACK TO MY ORDERS
        </button>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/account/orders"
        className="mb-6 inline-flex items-center gap-2 text-xs text-muted transition-colors hover:text-primary"
      >
        ← Back to My Orders
      </Link>

      {/* Order Header */}
      <div className="mb-6 border border-border bg-white p-6 sm:p-8">
        <p className="text-[10px] tracking-[0.2em] text-muted">
          ORDER DETAILS
        </p>

        <div className="mt-3 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <h1 className="font-serif text-2xl text-primary sm:text-3xl">
              Order #{order.orderNumber}
            </h1>

            <p className="mt-2 text-xs text-muted">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>

          <span
            className={`w-fit px-4 py-2 text-xs font-medium ${getStatusStyle(order.status)}`}
          >
            {formatStatus(order.status)}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2">
          <div>
            <p className="text-[10px] tracking-wider text-muted">
              PAYMENT STATUS
            </p>
            <p className="mt-2 text-sm font-medium text-foreground">
              {formatStatus(order.paymentStatus)}
            </p>
          </div>

          <div>
            <p className="text-[10px] tracking-wider text-muted">
              FULFILMENT STATUS
            </p>
            <p className="mt-2 text-sm font-medium text-foreground">
              {formatStatus(order.fulfilmentStatus)}
            </p>
          </div>
        </div>
      </div>

      {/* Purchased Products */}
      <div className="mb-6 border border-border bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-primary">
          Items Ordered
        </h2>

        <div className="mt-5 divide-y divide-border">
          {order.items.length > 0 ? (
            order.items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 py-5 first:pt-0 last:pb-0"
              >
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden bg-[#F8F4ED]">
                  {item.productImage ? (
                    <Image
                        src={item.productImage}
                        alt={item.productName}
                        width={96}
                        height={96}
                        unoptimized
                        className="h-full w-full object-cover"
                    />
                    ) : (
                    <span className="font-serif text-xs text-muted">
                      Jewellery
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-medium text-foreground">
                      {item.productName}
                    </h3>

                    {item.productSku && (
                      <p className="mt-1 text-xs text-muted">
                        SKU: {item.productSku}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-muted">
                      Quantity: {item.quantity}
                    </p>
                  </div>

                  <div className="text-sm font-medium text-primary sm:text-right">
                    {formatPrice(item.totalPrice)}
                    <p className="mt-1 text-xs font-normal text-muted">
                      {formatPrice(item.unitPrice)} each
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <p className="py-6 text-sm text-muted">
              No product information is available for this order.
            </p>
          )}
        </div>
      </div>

      {/* Shipping Address */}
      <div className="mb-6 border border-border bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-primary">
          Shipping Address
        </h2>

        <div className="mt-5 space-y-2 text-sm text-foreground">
          <p className="font-medium">{order.shippingFullName}</p>
          <p>{order.shippingAddress1}</p>

          {order.shippingAddress2 && (
            <p>{order.shippingAddress2}</p>
          )}

          {order.shippingLandmark && (
            <p>Landmark: {order.shippingLandmark}</p>
          )}

          <p>
            {order.shippingCity}, {order.shippingState} -{" "}
            {order.shippingPostalCode}
          </p>

          <p>{order.shippingCountry}</p>

          <p className="pt-2 text-muted">
            Phone: {order.shippingPhone}
          </p>
        </div>
      </div>

      {/* Price Summary */}
      <div className="border border-border bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-primary">
          Price Summary
        </h2>

        <div className="mt-5 space-y-4 text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted">Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">
              Discount
              {order.couponCode && (
                <span className="ml-1 text-xs">
                  ({order.couponCode})
                </span>
              )}
            </span>
            <span className="text-green-700">
              -{formatPrice(order.discountAmount)}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">Shipping</span>
            <span>{formatPrice(order.shippingAmount)}</span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">Tax</span>
            <span>{formatPrice(order.taxAmount)}</span>
          </div>

          <div className="flex justify-between border-t border-border pt-5">
            <span className="font-medium text-foreground">
              Total Amount
            </span>
            <span className="text-lg font-semibold text-primary">
              {formatPrice(order.totalAmount)}
            </span>
          </div>
        </div>

        {order.notes && (
          <div className="mt-6 border-t border-border pt-5">
            <p className="text-xs tracking-wider text-muted">
              ORDER NOTES
            </p>
            <p className="mt-2 text-sm text-foreground">
              {order.notes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
