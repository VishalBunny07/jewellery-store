
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  X,
  Package,
  MapPin,
  User,
  CreditCard,
  Clock,
  Truck,
  RefreshCw,
} from "lucide-react";

type OrderDetails = {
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
  shippingFullName: string;
  shippingPhone: string;
  shippingAddress1: string;
  shippingAddress2: string | null;
  shippingLandmark: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  paymentProvider: string | null;
  paymentMethod: string | null;
  recordedPaymentStatus: string | null;
  shippingProvider: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: {
    productName: string;
    productSku: string;
    productImage: string | null;
    unitPrice: string;
    quantity: number;
    totalPrice: string;
  }[];
};

type Props = {
  orderId: string | null;
  onClose: () => void;
  onUpdated?: () => void;
};

function formatCurrency(value: string | number) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function formatDate(value: string | null) {
  if (!value) return "Not scheduled";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string | number | null;
}) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-[#30201F]">
        {value || "—"}
      </span>
    </div>
  );
}

export default function OrderDetailsPanel({
  orderId,
  onClose,
  onUpdated,
}: Props) {
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [error, setError] = useState<{
    orderId: string;
    message: string;
  } | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [shippingProvider, setShippingProvider] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState<string | null>(null);

  const allowedTransitions: Record<string, string[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["SHIPPED", "CANCELLED"],
    SHIPPED: ["DELIVERED"],
    DELIVERED: [],
    CANCELLED: [],
  };

  useEffect(() => {
  if (orderId === null) return;

  const requestedOrderId: string = orderId;
  const controller = new AbortController();

  async function loadOrder() {
    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(requestedOrderId)}`,
        {
          cache: "no-store",
          signal: controller.signal,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load order details."
        );
      }

      setOrder(data.order);
      setError(null);
    } catch (err) {
      if (
        err instanceof Error &&
        err.name === "AbortError"
      ) {
        return;
      }

      setError({
        orderId: requestedOrderId,
        message:
          err instanceof Error
            ? err.message
            : "Something went wrong.",
      });
    }
  }

  loadOrder();

  return () => controller.abort();
}, [orderId]);

  async function handleStatusUpdate() {
    if (!order || !nextStatus || isUpdating) return;

    if (
      nextStatus === "CANCELLED" &&
      !window.confirm(
        "Are you sure you want to cancel this order? Its reserved stock will be released."
      )
    ) {
      return;
    }

    if (nextStatus === "SHIPPED") {
      if (!shippingProvider.trim()) {
        setUpdateError("Please select or enter a shipping provider.");
        return;
      }

      if (
        shippingProvider !== "SELF_DELIVERY" &&
        !trackingNumber.trim()
      ) {
        setUpdateError("Tracking number is required for courier shipments.");
        return;
      }
    }

    setIsUpdating(true);
    setUpdateError(null);
    setUpdateSuccess(null);

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: nextStatus,
            shippingProvider,
            trackingNumber,
            trackingUrl,
            notes: adminNotes,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to update order status.");
      }

      const refreshResponse = await fetch(
        `/api/admin/orders/${encodeURIComponent(order.id)}`,
        { cache: "no-store" }
      );
      const refreshedData = await refreshResponse.json();

      if (!refreshResponse.ok || !refreshedData.success) {
        throw new Error(
          refreshedData.message || "Status updated, but order details could not be refreshed."
        );
      }

      setOrder(refreshedData.order);
      setNextStatus("");
      setShippingProvider("");
      setTrackingNumber("");
      setTrackingUrl("");
      setAdminNotes("");
      setUpdateSuccess(result.message || "Order status updated successfully.");
      onUpdated?.();
    } catch (err) {
      setUpdateError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setIsUpdating(false);
    }
  }

  if (!orderId) return null;

  const isCurrentOrder = order?.id === orderId;
  const currentError =
    error?.orderId === orderId ? error.message : null;

  return (
    <div className="fixed inset-0 z-100 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close order details"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      {/* Details Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Order details"
        className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#F8F6F2] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E9E1D8] bg-white px-6 py-5">
          <div>
            <p className="text-xs tracking-widest text-[#927B68]">
              ORDER DETAILS
            </p>

            <h2 className="mt-1 font-serif text-xl text-[#30201F]">
              {isCurrentOrder
                ? order.orderNumber
                : "Order Details"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 transition hover:bg-gray-100"
          >
            <X size={21} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {!isCurrentOrder && !currentError && (
            <p className="py-16 text-center text-sm text-gray-500">
              Loading order details...
            </p>
          )}

          {currentError && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
              {currentError}
            </div>
          )}

          {isCurrentOrder && order && (
            <div className="space-y-6">
              {/* Order Summary */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                <h3 className="mb-4 font-serif text-lg text-[#30201F]">
                  Order Summary
                </h3>

                <DetailRow
                  label="Order Number"
                  value={order.orderNumber}
                />

                <DetailRow
                  label="Order Status"
                  value={order.status}
                />

                <DetailRow
                  label="Payment Status"
                  value={order.paymentStatus}
                />

                <DetailRow
                  label="Recorded Payment Status"
                  value={order.recordedPaymentStatus}
                />

                <DetailRow
                  label="Fulfilment Status"
                  value={order.fulfilmentStatus}
                />

                <DetailRow
                  label="Payment Method"
                  value={
                    order.paymentMethod ||
                    order.paymentProvider
                  }
                />

                <DetailRow
                  label="Ordered Date & Time"
                  value={formatDateTime(order.createdAt)}
                />

                <DetailRow
                  label="Estimated Delivery"
                  value="Not scheduled"
                />

                <DetailRow
                  label="Shipped Date"
                  value={formatDate(order.shippedAt)}
                />

                <DetailRow
                  label="Delivered Date"
                  value={formatDate(order.deliveredAt)}
                />
              </section>

              {/* Order Status Management */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Truck size={18} className="text-[#927B68]" />
                  <h3 className="font-serif text-lg text-[#30201F]">
                    Manage Order Status
                  </h3>
                </div>

                <DetailRow label="Current Status" value={order.status} />

                {allowedTransitions[order.status]?.length ? (
                  <div className="mt-3 space-y-4">
                    <div>
                      <label
                        htmlFor="next-order-status"
                        className="mb-2 block text-sm font-medium text-[#30201F]"
                      >
                        Update status
                      </label>
                      <select
                        id="next-order-status"
                        value={nextStatus}
                        onChange={(event) => {
                          setNextStatus(event.target.value);
                          setUpdateError(null);
                          setUpdateSuccess(null);
                        }}
                        disabled={isUpdating}
                        className="w-full rounded-lg border border-[#DED4C9] bg-white px-3 py-2.5 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
                      >
                        <option value="">Select next status</option>
                        {allowedTransitions[order.status].map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>

                    {nextStatus === "SHIPPED" && (
                      <div className="space-y-3 rounded-lg bg-[#F8F6F2] p-4">
                        <div>
                          <label
                            htmlFor="shipping-provider"
                            className="mb-1.5 block text-sm font-medium text-[#30201F]"
                          >
                            Shipping provider
                          </label>
                          <select
                            id="shipping-provider"
                            value={shippingProvider}
                            onChange={(event) => setShippingProvider(event.target.value)}
                            disabled={isUpdating}
                            className="w-full rounded-lg border border-[#DED4C9] bg-white px-3 py-2.5 text-sm"
                          >
                            <option value="">Select provider</option>
                            <option value="SELF_DELIVERY">Self Delivery</option>
                            <option value="India Post">India Post</option>
                            <option value="Blue Dart">Blue Dart</option>
                            <option value="Delhivery">Delhivery</option>
                            <option value="DTDC">DTDC</option>
                          </select>
                        </div>

                        {shippingProvider !== "SELF_DELIVERY" && (
                          <div>
                            <label
                              htmlFor="tracking-number"
                              className="mb-1.5 block text-sm font-medium text-[#30201F]"
                            >
                              Tracking number
                            </label>
                            <input
                              id="tracking-number"
                              value={trackingNumber}
                              onChange={(event) => setTrackingNumber(event.target.value)}
                              placeholder="Enter tracking number"
                              disabled={isUpdating}
                              className="w-full rounded-lg border border-[#DED4C9] bg-white px-3 py-2.5 text-sm"
                            />
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="tracking-url"
                            className="mb-1.5 block text-sm font-medium text-[#30201F]"
                          >
                            Tracking URL (optional)
                          </label>
                          <input
                            id="tracking-url"
                            type="url"
                            value={trackingUrl}
                            onChange={(event) => setTrackingUrl(event.target.value)}
                            placeholder="https://..."
                            disabled={isUpdating}
                            className="w-full rounded-lg border border-[#DED4C9] bg-white px-3 py-2.5 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="admin-order-notes"
                        className="mb-1.5 block text-sm font-medium text-[#30201F]"
                      >
                        Admin notes (optional)
                      </label>
                      <textarea
                        id="admin-order-notes"
                        value={adminNotes}
                        onChange={(event) => setAdminNotes(event.target.value)}
                        rows={2}
                        disabled={isUpdating}
                        placeholder="Add an internal note..."
                        className="w-full resize-y rounded-lg border border-[#DED4C9] bg-white px-3 py-2.5 text-sm"
                      />
                    </div>

                    {updateError && (
                      <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {updateError}
                      </p>
                    )}

                    {updateSuccess && (
                      <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {updateSuccess}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleStatusUpdate}
                      disabled={!nextStatus || isUpdating}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#30201F] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#493331] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isUpdating && <RefreshCw size={16} className="animate-spin" />}
                      {isUpdating ? "Updating..." : `Update to ${nextStatus || "selected status"}`}
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg bg-[#F8F6F2] p-3 text-sm text-gray-600">
                    This order has reached a final status. No further status changes are available.
                  </p>
                )}

                <p className="mt-3 text-xs leading-5 text-gray-500">
                  Payment status is managed separately and will not change when the order status is updated.
                </p>
              </section>

              {/* Customer Information */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <User
                    size={18}
                    className="text-[#927B68]"
                  />

                  <h3 className="font-serif text-lg text-[#30201F]">
                    Customer Information
                  </h3>
                </div>

                <DetailRow
                  label="Full Name"
                  value={order.shippingFullName}
                />

                <DetailRow
                  label="Account Name"
                  value={order.customerName}
                />

                <DetailRow
                  label="Email"
                  value={order.customerEmail}
                />

                <DetailRow
                  label="Mobile Number"
                  value={order.shippingPhone}
                />
              </section>

              {/* Delivery Address */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <MapPin
                    size={18}
                    className="text-[#927B68]"
                  />

                  <h3 className="font-serif text-lg text-[#30201F]">
                    Delivery Address
                  </h3>
                </div>

                <p className="text-sm leading-7 text-gray-600">
                  {order.shippingFullName}
                  <br />
                  {order.shippingAddress1}

                  {order.shippingAddress2 && (
                    <>
                      <br />
                      {order.shippingAddress2}
                    </>
                  )}

                  {order.shippingLandmark && (
                    <>
                      <br />
                      Landmark: {order.shippingLandmark}
                    </>
                  )}

                  <br />
                  {order.shippingCity}, {order.shippingState} -{" "}
                  {order.shippingPostalCode}
                  <br />
                  {order.shippingCountry}
                </p>
              </section>

              {/* Payment Details */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <CreditCard
                    size={18}
                    className="text-[#927B68]"
                  />

                  <h3 className="font-serif text-lg text-[#30201F]">
                    Payment & Price Details
                  </h3>
                </div>

                <DetailRow
                  label="Subtotal"
                  value={formatCurrency(order.subtotal)}
                />

                <DetailRow
                  label="Discount"
                  value={formatCurrency(order.discountAmount)}
                />

                <DetailRow
                  label="Shipping"
                  value={formatCurrency(order.shippingAmount)}
                />

                <DetailRow
                  label="Tax"
                  value={formatCurrency(order.taxAmount)}
                />

                <div className="mt-3 border-t border-[#EEE7DF] pt-3">
                  <div className="flex justify-between gap-4">
                    <span className="font-semibold text-[#30201F]">
                      Total Amount
                    </span>

                    <span className="font-semibold text-[#30201F]">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>
              </section>

              {/* Ordered Products */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Package
                    size={18}
                    className="text-[#927B68]"
                  />

                  <h3 className="font-serif text-lg text-[#30201F]">
                    Ordered Products
                  </h3>
                </div>

                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.productSku}-${index}`}
                      className="flex gap-4 border-b border-[#EEE7DF] pb-4 last:border-0 last:pb-0"
                    >
                      {item.productImage ? (
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F8F6F2]">
                          <Image
                            src={item.productImage}
                            alt={item.productName}
                            fill
                            unoptimized
                            className="object-contain p-2"
                          />
                        </div>
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-[#F8F6F2]">
                          <Package className="text-gray-400" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#30201F]">
                          {item.productName}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          SKU: {item.productSku}
                        </p>

                        <p className="mt-2 text-sm text-gray-600">
                          Qty: {item.quantity} ×{" "}
                          {formatCurrency(item.unitPrice)}
                        </p>
                      </div>

                      <p className="whitespace-nowrap text-sm font-semibold text-[#30201F]">
                        {formatCurrency(item.totalPrice)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Shipment Details */}
              {(order.shippingProvider ||
                order.trackingNumber ||
                order.trackingUrl) && (
                <section className="rounded-xl border border-[#E9E1D8] bg-white p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Clock
                      size={18}
                      className="text-[#927B68]"
                    />

                    <h3 className="font-serif text-lg text-[#30201F]">
                      Shipment Details
                    </h3>
                  </div>

                  <DetailRow
                    label="Courier"
                    value={order.shippingProvider}
                  />

                  <DetailRow
                    label="Tracking Number"
                    value={order.trackingNumber}
                  />

                  {order.trackingUrl && (
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block text-sm font-medium text-[#927B68] underline"
                    >
                      Track Shipment
                    </a>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
