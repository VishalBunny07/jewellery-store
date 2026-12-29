"use client";

import { useEffect, useState } from "react";

type Address = {
  id: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  addressType: string;
  isDefault: boolean;
  createdAt: string;
};

type OrderItem = {
  id: string;
  productName: string;
  productSku: string;
  productImage: string | null;
  unitPrice: number | string;
  quantity: number;
  totalPrice: number | string;
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  subtotal: number | string;
  discountAmount: number | string;
  shippingAmount: number | string;
  taxAmount: number | string;
  totalAmount: number | string;
  couponCode: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
};

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  createdAt: string;
  updatedAt: string;
  addresses: Address[];
  orders: Order[];
};

type CustomerDetailsPanelProps = {
  customerId: string;
  onClose: () => void;
};

export default function CustomerDetailsPanel({
  customerId,
  onClose,
}: CustomerDetailsPanelProps) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Fetch customer details
  useEffect(() => {
    let cancelled = false;

    async function fetchCustomer() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/admin/customers/${customerId}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load customer");
        }

        if (!cancelled) {
          setCustomer(data.customer);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchCustomer();

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  // Activate / Deactivate customer
  const handleStatusChange = async () => {
    if (!customer || isUpdatingStatus) return;

    const nextStatus =
      customer.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    const action =
      nextStatus === "INACTIVE" ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${customer.name}?`
    );

    if (!confirmed) return;

    try {
      setIsUpdatingStatus(true);

      const response = await fetch(
        `/api/admin/customers/${customerId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to update customer status"
        );
      }

      setCustomer((previous) =>
        previous
          ? {
              ...previous,
              status: data.customer.status,
            }
          : previous
      );

      window.alert(data.message);
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Format currency
  const formatCurrency = (amount: number | string) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);

  // Format date
  const formatDate = (date: string) =>
    new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  // Status badge styles
  const getStatusClass = (status: string) => {
    const normalized = status.toUpperCase();

    if (
      normalized === "ACTIVE" ||
      normalized === "PAID" ||
      normalized === "DELIVERED" ||
      normalized === "COMPLETED"
    ) {
      return "bg-green-100 text-green-700";
    }

    if (
      normalized === "PENDING" ||
      normalized === "PROCESSING" ||
      normalized === "CONFIRMED"
    ) {
      return "bg-yellow-100 text-yellow-700";
    }

    if (
      normalized === "CANCELLED" ||
      normalized === "FAILED" ||
      normalized === "INACTIVE" ||
      normalized === "REFUNDED"
    ) {
      return "bg-red-100 text-red-700";
    }

    return "bg-gray-100 text-gray-600";
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay */}
      <button
        type="button"
        aria-label="Close customer details"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      {/* Main Panel */}
      <div className="relative flex h-full w-full max-w-3xl flex-col bg-[#FCFAF7] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E9E1D8] bg-white px-6 py-5">
          <div>
            <p className="text-sm text-[#927B68]">
              Store Management
            </p>

            <h2 className="mt-1 font-serif text-2xl text-[#30201F]">
              Customer Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E9E1D8] text-xl text-[#30201F] transition hover:bg-[#E9E1D8]"
            aria-label="Close panel"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex min-h-60 items-center justify-center">
              <p className="text-sm text-gray-500">
                Loading customer details...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {error}
            </div>
          ) : customer ? (
            <div className="space-y-6">
              {/* Customer Profile */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#E9E1D8] font-serif text-2xl text-[#30201F]">
                      {customer.name.charAt(0).toUpperCase()}
                    </div>

                    <div>
                      <h3 className="text-xl font-semibold text-[#30201F]">
                        {customer.name}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {customer.email}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {customer.phone || "Phone not provided"}
                      </p>
                    </div>
                  </div>

                  {/* Customer Status and Action */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                        customer.status
                      )}`}
                    >
                      {customer.status}
                    </span>

                    <button
                      type="button"
                      onClick={handleStatusChange}
                      disabled={isUpdatingStatus}
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        customer.status === "ACTIVE"
                          ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                          : "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                      }`}
                    >
                      {isUpdatingStatus
                        ? "Updating..."
                        : customer.status === "ACTIVE"
                          ? "Deactivate Customer"
                          : "Activate Customer"}
                    </button>
                  </div>
                </div>

                {/* Customer Information */}
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-lg bg-[#FCFAF7] p-4">
                    <p className="text-xs text-gray-500">
                      Customer ID
                    </p>

                    <p className="mt-1 font-medium text-[#30201F]">
                      {customer.id}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FCFAF7] p-4">
                    <p className="text-xs text-gray-500">
                      Registered On
                    </p>

                    <p className="mt-1 font-medium text-[#30201F]">
                      {formatDate(customer.createdAt)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FCFAF7] p-4">
                    <p className="text-xs text-gray-500">
                      Email Verification
                    </p>

                    <p className="mt-1 font-medium text-[#30201F]">
                      {customer.emailVerified
                        ? "Verified"
                        : "Not Verified"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#FCFAF7] p-4">
                    <p className="text-xs text-gray-500">
                      Phone Verification
                    </p>

                    <p className="mt-1 font-medium text-[#30201F]">
                      {customer.phoneVerified
                        ? "Verified"
                        : "Not Verified"}
                    </p>
                  </div>
                </div>
              </section>

              {/* Saved Addresses */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-6">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="font-serif text-xl text-[#30201F]">
                    Saved Addresses
                  </h3>

                  <span className="rounded-full bg-[#E9E1D8] px-3 py-1 text-xs font-medium text-[#30201F]">
                    {customer.addresses.length}
                  </span>
                </div>

                {customer.addresses.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No saved addresses found.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {customer.addresses.map((address) => (
                      <div
                        key={address.id}
                        className="rounded-lg border border-[#E9E1D8] p-4"
                      >
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#FCFAF7] px-3 py-1 text-xs font-medium text-[#927B68]">
                            {address.addressType}
                          </span>

                          {address.isDefault && (
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                              Default Address
                            </span>
                          )}
                        </div>

                        <p className="font-medium text-[#30201F]">
                          {address.fullName}
                        </p>

                        <p className="mt-1 text-sm text-gray-600">
                          {address.phone}
                        </p>

                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          {address.addressLine1}
                          {address.addressLine2
                            ? `, ${address.addressLine2}`
                            : ""}
                          {address.landmark
                            ? `, ${address.landmark}`
                            : ""}
                          {`, ${address.city}, ${address.state} - ${address.postalCode}, ${address.country}`}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Order History */}
              <section className="rounded-xl border border-[#E9E1D8] bg-white p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-serif text-xl text-[#30201F]">
                    Order History
                  </h3>

                  <span className="rounded-full bg-[#E9E1D8] px-3 py-1 text-xs font-medium text-[#30201F]">
                    {customer.orders.length} Orders
                  </span>
                </div>

                {customer.orders.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    This customer has not placed any orders yet.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {customer.orders.map((order) => (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-lg border border-[#E9E1D8]"
                      >
                        {/* Order Header */}
                        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FCFAF7] p-4">
                          <div>
                            {/* Clickable Order Number */}
                            <a
                              href={`/admin/orders?orderId=${encodeURIComponent(
                                order.id
                              )}`}
                              className="font-semibold text-[#30201F] underline decoration-[#927B68] underline-offset-4 transition hover:text-[#927B68]"
                              title="View this order in Order Management"
                            >
                              {order.orderNumber}
                            </a>

                            <p className="mt-1 text-xs text-gray-500">
                              {formatDate(order.createdAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                                order.status
                              )}`}
                            >
                              {order.status}
                            </span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                                order.paymentStatus
                              )}`}
                            >
                              {order.paymentStatus}
                            </span>
                          </div>
                        </div>

                        {/* Order Items */}
                        <div className="space-y-3 p-4">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-4"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-[#30201F]">
                                  {item.productName}
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                  SKU: {item.productSku || "—"} | Qty:{" "}
                                  {item.quantity} | Unit Price:{" "}
                                  {formatCurrency(item.unitPrice)}
                                </p>
                              </div>

                              <p className="shrink-0 text-sm font-medium text-[#30201F]">
                                {formatCurrency(item.totalPrice)}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Order Summary */}
                        <div className="border-t border-[#E9E1D8] p-4">
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between text-gray-600">
                              <span>Subtotal</span>
                              <span>
                                {formatCurrency(order.subtotal)}
                              </span>
                            </div>

                            <div className="flex justify-between text-gray-600">
                              <span>Discount</span>
                              <span>
                                -{formatCurrency(order.discountAmount)}
                              </span>
                            </div>

                            <div className="flex justify-between text-gray-600">
                              <span>Shipping</span>
                              <span>
                                {formatCurrency(order.shippingAmount)}
                              </span>
                            </div>

                            <div className="flex justify-between text-gray-600">
                              <span>Tax</span>
                              <span>
                                {formatCurrency(order.taxAmount)}
                              </span>
                            </div>

                            {order.couponCode && (
                              <div className="flex justify-between text-gray-600">
                                <span>Coupon</span>
                                <span>{order.couponCode}</span>
                              </div>
                            )}

                            <div className="flex justify-between border-t border-[#E9E1D8] pt-3 text-base font-semibold text-[#30201F]">
                              <span>Total Amount</span>

                              <span>
                                {formatCurrency(order.totalAmount)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2 text-xs">
                            <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-600">
                              Fulfilment: {order.fulfilmentStatus}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              Customer details could not be found.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E9E1D8] bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg bg-[#30201F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#4A3432]"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}