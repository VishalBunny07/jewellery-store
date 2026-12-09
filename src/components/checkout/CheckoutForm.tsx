
"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import CheckoutAddress, {
  type CheckoutAddressData,
} from "@/components/checkout/CheckoutAddress";

import { useCart } from "@/context/CartContext";
import { CHECKOUT_CONFIG } from "@/config/checkout";

type PaymentMethod = "RAZORPAY" | "COD";

const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);

export default function CheckoutForm() {
  const router = useRouter();

  const {
    cartItems,
    subtotal,
    isCartLoaded,
    clearCart,
  } = useCart();

  const [selectedAddress, setSelectedAddress] =
    useState<CheckoutAddressData | null>(null);

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("COD");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleSelectAddress = useCallback(
    (address: CheckoutAddressData) => {
      setSelectedAddress(address);
      setErrorMessage("");
    },
    []
  );

  // Shipping calculation
  const threshold = CHECKOUT_CONFIG.freeShippingThreshold;

  const shippingCharge =
    threshold !== null && subtotal >= threshold
      ? 0
      : CHECKOUT_CONFIG.shippingCharge;

  const total = subtotal + shippingCharge;

  // Place order
  const handlePlaceOrder = async () => {
    if (isSubmitting) return;

    setErrorMessage("");

    if (!selectedAddress) {
      setErrorMessage("Please select a delivery address.");
      return;
    }

    if (cartItems.length === 0) {
      setErrorMessage("Your cart is empty.");
      return;
    }

    if (paymentMethod === "RAZORPAY") {
      setErrorMessage(
        "Online payment is not available yet. Please select Cash on Delivery."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          addressId: selectedAddress.id,
          paymentMethod,
          items: cartItems.map((item) => ({
            productId: Number(item.product.id),
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            data.error ||
            "Unable to place your order. Please try again."
        );
      }

      // Clear cart only after successful order creation
      clearCart();

      // Redirect to order confirmation
      router.push(`/order-confirmation/${data.order.id}`);
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

      setIsSubmitting(false);
    }
  };

  // Cart loading state
  if (!isCartLoaded) {
    return (
      <div className="mt-8 py-10 text-center text-gray-500">
        Loading your checkout...
      </div>
    );
  }

  // Empty cart state
  if (cartItems.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-gray-200 p-8 text-center">
        <h2 className="text-xl font-semibold text-gray-900">
          Your cart is empty
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Add some jewellery to your cart before proceeding.
        </p>

        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-[#8B1E3F] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#701831]"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">

      {/* LEFT SECTION */}
      <div className="space-y-8 lg:col-span-2">

        {/* DELIVERY ADDRESS */}
        <section>
          <h2 className="mb-4 text-xl font-semibold text-gray-900">
            Delivery Address
          </h2>

          <CheckoutAddress
            selectedAddressId={selectedAddress?.id ?? null}
            onSelectAddress={handleSelectAddress}
          />

          {selectedAddress && (
            <div className="mt-4 rounded-xl border border-[#8B1E3F]/20 bg-[#8B1E3F]/5 p-4">
              <p className="text-sm font-semibold text-gray-900">
                Selected Delivery Address
              </p>

              <div className="mt-2 text-sm leading-6 text-gray-600">
                <p className="font-medium text-gray-900">
                  {selectedAddress.fullName}
                </p>

                <p>{selectedAddress.addressLine1}</p>

                {selectedAddress.addressLine2 && (
                  <p>{selectedAddress.addressLine2}</p>
                )}

                {selectedAddress.landmark && (
                  <p>Landmark: {selectedAddress.landmark}</p>
                )}

                <p>
                  {selectedAddress.city},{" "}
                  {selectedAddress.state} -{" "}
                  {selectedAddress.postalCode}
                </p>

                <p>{selectedAddress.country}</p>

                <p className="mt-1">
                  Phone: {selectedAddress.phone}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* PAYMENT METHOD */}
        <section>
          <h2 className="mb-4 text-xl font-semibold text-gray-900">
            Payment Method
          </h2>

          <div className="space-y-3">

            {/* RAZORPAY */}
            <label
              className={`flex cursor-pointer items-start gap-4 rounded-xl border p-5 transition ${
                paymentMethod === "RAZORPAY"
                  ? "border-[#8B1E3F] bg-[#8B1E3F]/5"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="RAZORPAY"
                checked={paymentMethod === "RAZORPAY"}
                onChange={() => setPaymentMethod("RAZORPAY")}
                disabled={isSubmitting}
                className="mt-1 h-4 w-4 accent-[#8B1E3F]"
              />

              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-gray-900">
                    Online Payment
                  </span>

                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                    Razorpay
                  </span>
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Pay securely online using UPI, debit cards,
                  credit cards, net banking and other supported
                  payment methods.
                </p>

                <p className="mt-2 text-xs text-amber-700">
                  Online payment is not available yet.
                </p>
              </div>
            </label>

            {/* CASH ON DELIVERY */}
            <label
              className={`flex cursor-pointer items-start gap-4 rounded-xl border p-5 transition ${
                paymentMethod === "COD"
                  ? "border-[#8B1E3F] bg-[#8B1E3F]/5"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="COD"
                checked={paymentMethod === "COD"}
                onChange={() => setPaymentMethod("COD")}
                disabled={isSubmitting}
                className="mt-1 h-4 w-4 accent-[#8B1E3F]"
              />

              <div className="flex-1">
                <span className="font-semibold text-gray-900">
                  Cash on Delivery
                </span>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Pay for your order when it is delivered to
                  your doorstep.
                </p>
              </div>
            </label>

          </div>
        </section>

      </div>

      {/* RIGHT SECTION: ORDER SUMMARY */}
      <aside className="h-fit rounded-xl border border-gray-200 bg-white p-5">

        <h2 className="text-xl font-semibold text-gray-900">
          Order Summary
        </h2>

        {/* PRODUCTS */}
        <div className="mt-5 space-y-4">

          {cartItems.map((item) => (
            <div
              key={item.product.id}
              className="flex gap-3"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                <Image
                  src={item.product.image}
                  alt={item.product.name}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-gray-900">
                  {item.product.name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Quantity: {item.quantity}
                </p>

                <p className="mt-1 text-sm font-semibold text-gray-900">
                  {formatPrice(
                    item.product.price * item.quantity
                  )}
                </p>
              </div>
            </div>
          ))}

        </div>

        {/* PRICE DETAILS */}
        <div className="mt-5 space-y-3 border-t border-gray-200 pt-4 text-sm">

          <div className="flex justify-between">
            <span className="text-gray-600">
              Subtotal
            </span>

            <span className="font-medium text-gray-900">
              {formatPrice(subtotal)}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-gray-600">
              Shipping
            </span>

            <span className="font-medium text-gray-900">
              {shippingCharge === 0
                ? "Free"
                : formatPrice(shippingCharge)}
            </span>
          </div>

          <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-semibold">
            <span>Total Amount</span>

            <span className="text-[#8B1E3F]">
              {formatPrice(total)}
            </span>
          </div>

        </div>

        {/* SELECTED PAYMENT */}
        <div className="mt-5 rounded-lg bg-gray-50 p-3">
          <p className="text-xs text-gray-500">
            Selected Payment Method
          </p>

          <p className="mt-1 text-sm font-semibold text-gray-900">
            {paymentMethod === "RAZORPAY"
              ? "Online Payment (Razorpay)"
              : "Cash on Delivery"}
          </p>
        </div>

        <p className="mt-4 text-xs leading-5 text-gray-500">
          Taxes and discounts are not included in this calculation.
          Final order totals will be verified securely by the server.
        </p>

        {/* ERROR MESSAGE */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {/* PLACE ORDER BUTTON */}
        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={isSubmitting}
          className="mt-5 w-full rounded-lg bg-[#8B1E3F] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#701831] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Placing Your Order..." : "Place Order"}
        </button>

        <p className="mt-3 text-center text-xs text-gray-500">
          Your order details will be securely verified before confirmation.
        </p>

      </aside>

    </div>
  );
}
