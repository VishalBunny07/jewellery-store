"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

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
  createdAt: string;
  itemCount: number;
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
    month: "short",
    year: "numeric",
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

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOrders() {
      try {
        const response = await fetch("/api/account/orders", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your orders.");
        }

        if (active) {
          setOrders(data.orders || []);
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

    fetchOrders();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div className="mb-8 border-b border-border pb-6">
        <p className="text-[10px] tracking-[0.25em] text-muted">
          YOUR ACCOUNT
        </p>

        <h1 className="mt-2 font-serif text-3xl text-primary">
          My Orders
        </h1>

        <p className="mt-2 text-sm text-muted">
          View and track your jewellery purchases.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse border border-border bg-white p-6"
            >
              <div className="h-4 w-40 bg-[#F1ECE5]" />
              <div className="mt-4 h-4 w-56 bg-[#F1ECE5]" />
              <div className="mt-6 h-8 w-full bg-[#F1ECE5]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error}
          <button
            onClick={() => window.location.reload()}
            className="ml-2 underline"
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-border bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#F8F4ED]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              className="h-9 w-9 text-primary"
              aria-hidden="true"
            >
              <path d="M6 8h12l1 12H5L6 8Z" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" />
              <path d="M9 13h6" />
            </svg>
          </div>

          <h2 className="mt-6 font-serif text-2xl text-primary">
            No Orders Yet
          </h2>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
            Your jewellery journey starts here. Explore our collection
            and find something special for yourself or someone you love.
          </p>

          <Link
            href="/"
            className="mt-8 inline-flex items-center justify-center bg-primary px-8 py-3 text-xs tracking-[0.15em] text-white transition-colors hover:bg-primary-dark"
          >
            START SHOPPING
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="mb-5 text-sm text-muted">
            {orders.length} {orders.length === 1 ? "order" : "orders"} found
          </p>

          {orders.map((order) => (
            <div
              key={order.id}
              className="border border-border bg-white p-5 sm:p-6"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-[10px] tracking-[0.15em] text-muted">
                    ORDER NUMBER
                  </p>

                  <h2 className="mt-1 font-medium text-primary">
                    {order.orderNumber}
                  </h2>

                  <p className="mt-2 text-xs text-muted">
                    Placed on {formatDate(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <span
                    className={`px-3 py-1.5 text-[10px] font-medium ${getStatusStyle(order.status)}`}
                  >
                    {formatStatus(order.status)}
                  </span>

                  <span
                    className={`px-3 py-1.5 text-[10px] font-medium ${getStatusStyle(order.paymentStatus)}`}
                  >
                    Payment: {formatStatus(order.paymentStatus)}
                  </span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 sm:grid-cols-3">
                <div>
                  <p className="text-[10px] tracking-wider text-muted">
                    ITEMS
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {order.itemCount} {order.itemCount === 1 ? "Item" : "Items"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] tracking-wider text-muted">
                    TOTAL AMOUNT
                  </p>
                  <p className="mt-1 text-sm font-medium text-primary">
                    {formatPrice(order.totalAmount)}
                  </p>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[10px] tracking-wider text-muted">
                    FULFILMENT
                  </p>
                  <p className="mt-1 text-sm text-foreground">
                    {formatStatus(order.fulfilmentStatus)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-end border-t border-border pt-4">
                <Link
                  href={`/account/orders/${order.id}`}
                  className="text-xs font-medium tracking-wider text-primary transition-colors hover:text-[#A17D49]"
                >
                  VIEW DETAILS →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
