
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

type OrderItem = {
  id: string;
  productName: string;
  productSku: string | null;
  productImage: string | null;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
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
  createdAt: string;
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

function OrderConfirmationContent() {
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
          throw new Error(
            data.message || "Unable to load order confirmation."
          );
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
      <div className="mx-auto max-w-4xl space-y-5 px-4 py-16">
        <div className="mx-auto h-16 w-16 animate-pulse rounded-full bg-[#F1ECE5]" />
        <div className="mx-auto h-8 w-64 animate-pulse bg-[#F1ECE5]" />
        <div className="h-48 animate-pulse bg-[#F1ECE5]" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-primary">
          Unable to Load Order
        </h1>

        <p className="mt-3 text-sm text-muted">
          {error || "The requested order could not be found."}
        </p>

        <button
          onClick={() => router.push("/account/orders")}
          className="mt-7 bg-primary px-7 py-3 text-xs tracking-wider text-white transition hover:bg-primary-dark"
        >
          VIEW MY ORDERS
        </button>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-16">

      {/* SUCCESS HEADER */}
      <section className="border border-border bg-white px-6 py-10 text-center sm:px-12">

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-8 w-8 text-green-700"
          >
            <path
              d="M5 12.5 9.5 17 19 7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p className="mt-6 text-[10px] tracking-[0.25em] text-muted">
          ORDER CONFIRMATION
        </p>

        <h1 className="mt-3 font-serif text-3xl text-primary sm:text-4xl">
          Thank You for Your Order!
        </h1>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted">
          Your order has been successfully placed.
          We appreciate your trust.
        </p>

        <div className="mt-7 border-t border-border pt-6">
          <p className="text-xs text-muted">YOUR ORDER NUMBER</p>

          <p className="mt-2 break-all text-lg font-semibold tracking-wide text-primary">
            {order.orderNumber}
          </p>

          <p className="mt-2 text-xs text-muted">
            Placed on {formatDate(order.createdAt)}
          </p>
        </div>
      </section>

      {/* ORDER ITEMS */}
      <section className="mt-6 border border-border bg-white p-6 sm:p-8">
        <h2 className="font-serif text-xl text-primary">
          Order Summary
        </h2>

        <div className="mt-5 divide-y divide-border">
          {order.items.map((item) => (
            <div key={item.id} className="flex gap-4 py-5 first:pt-0 last:pb-0">

              <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-[#F8F4ED]">
                {item.productImage ? (
                  <Image
                    src={item.productImage}
                    alt={item.productName}
                    fill
                    unoptimized
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted">
                    Jewellery
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-medium text-foreground">
                    {item.productName}
                  </h3>

                  {item.productSku && (
                    <p className="mt-1 text-xs text-muted">
                      SKU: {item.productSku}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-muted">
                    Quantity: {item.quantity}
                  </p>
                </div>

                <p className="text-sm font-semibold text-primary sm:text-right">
                  {formatPrice(item.totalPrice)}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* PRICE DETAILS */}
        <div className="mt-5 space-y-3 border-t border-border pt-5 text-sm">

          <div className="flex justify-between gap-4">
            <span className="text-muted">Subtotal</span>
            <span>{formatPrice(order.subtotal)}</span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted">Discount</span>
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

          <div className="flex justify-between border-t border-border pt-4 text-base font-semibold">
            <span>Total Amount</span>
            <span className="text-primary">
              {formatPrice(order.totalAmount)}
            </span>
          </div>
        </div>
      </section>

      {/* DELIVERY AND PAYMENT */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">

        <section className="border border-border bg-white p-6">
          <h2 className="font-serif text-xl text-primary">
            Delivery Address
          </h2>

          <div className="mt-4 space-y-2 text-sm leading-6 text-foreground">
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
        </section>

        <section className="border border-border bg-white p-6">
          <h2 className="font-serif text-xl text-primary">
            Payment Details
          </h2>

          <div className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-xs text-muted">PAYMENT METHOD</p>
              <p className="mt-1 font-medium text-foreground">
                Cash on Delivery
              </p>
            </div>

            <div>
              <p className="text-xs text-muted">PAYMENT STATUS</p>
              <p className="mt-1 font-medium text-amber-700">
                {order.paymentStatus.replace(/_/g, " ")}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted">ORDER STATUS</p>
              <p className="mt-1 font-medium text-foreground">
                {order.status.replace(/_/g, " ")}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted">FULFILMENT STATUS</p>
              <p className="mt-1 font-medium text-foreground">
                {order.fulfilmentStatus.replace(/_/g, " ")}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-5">
            <p className="text-xs text-muted">AMOUNT TO BE PAID ON DELIVERY</p>
            <p className="mt-2 text-2xl font-semibold text-primary">
              {formatPrice(order.totalAmount)}
            </p>
          </div>
        </section>

      </div>

      {/* ACTION BUTTONS */}
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

        <Link
          href="/account/orders"
          className="bg-primary px-8 py-4 text-center text-xs font-medium tracking-wider text-white transition hover:bg-primary-dark"
        >
          VIEW MY ORDERS
        </Link>

        <Link
          href="/"
          className="border border-border bg-white px-8 py-4 text-center text-xs font-medium tracking-wider text-primary transition hover:bg-[#F8F4ED]"
        >
          CONTINUE SHOPPING
        </Link>

      </div>

    </main>
  );
}
export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          Loading your order confirmation...
        </div>
      }
    >
      <OrderConfirmationContent />
    </Suspense>
  );
}
