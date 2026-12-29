"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, RotateCcw, SlidersHorizontal } from "lucide-react";
import OrderDetailsPanel from "@/components/admin/OrderDetailsPanel";

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalAmount: string;
  status: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  createdAt: string | Date;
  itemCount: number;
  categories: string[];
};

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-700",
    CONFIRMED: "bg-blue-50 text-blue-700",
    PROCESSING: "bg-indigo-50 text-indigo-700",
    SHIPPED: "bg-purple-50 text-purple-700",
    DELIVERED: "bg-green-50 text-green-700",
    CANCELLED: "bg-red-50 text-red-700",
    PAID: "bg-green-50 text-green-700",
    UNPAID: "bg-amber-50 text-amber-700",
    FAILED: "bg-red-50 text-red-700",
    REFUNDED: "bg-gray-100 text-gray-700",
    UNFULFILLED: "bg-gray-100 text-gray-700",
    PARTIALLY_FULFILLED: "bg-purple-50 text-purple-700",
    FULFILLED: "bg-green-50 text-green-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        styles[status] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function AdminOrdersTable({
  orders,
  allCategories,
}: {
  orders: Order[];
  allCategories: string[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [manualSelectedOrderId, setManualSelectedOrderId] =
    useState<string | null>(null);

  // Derive selected order from URL or manual table selection.
  const orderIdFromUrl = searchParams.get("orderId");

  const selectedOrderId = orderIdFromUrl
    ? orders.some((order) => order.id === orderIdFromUrl)
      ? orderIdFromUrl
      : null
    : manualSelectedOrderId;

  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("ALL");
  const [paymentStatus, setPaymentStatus] = useState("ALL");
  const [fulfilmentStatus, setFulfilmentStatus] = useState("ALL");
  const [category, setCategory] = useState("ALL");

  // Use every active category from the database.
  const categories = useMemo(
    () => [...allCategories].sort((a, b) => a.localeCompare(b)),
    [allCategories]
  );

  // Filter orders.
  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        order.orderNumber.toLowerCase().includes(term) ||
        order.customerName.toLowerCase().includes(term) ||
        order.customerEmail.toLowerCase().includes(term);

      return (
        matchesSearch &&
        (orderStatus === "ALL" || order.status === orderStatus) &&
        (paymentStatus === "ALL" ||
          order.paymentStatus === paymentStatus) &&
        (fulfilmentStatus === "ALL" ||
          order.fulfilmentStatus === fulfilmentStatus) &&
        (category === "ALL" ||
          (order.categories ?? []).includes(category))
      );
    });
  }, [
    orders,
    search,
    orderStatus,
    paymentStatus,
    fulfilmentStatus,
    category,
  ]);

  const hasActiveFilters =
    search.trim() !== "" ||
    orderStatus !== "ALL" ||
    paymentStatus !== "ALL" ||
    fulfilmentStatus !== "ALL" ||
    category !== "ALL";

  function resetFilters() {
    setSearch("");
    setOrderStatus("ALL");
    setPaymentStatus("ALL");
    setFulfilmentStatus("ALL");
    setCategory("ALL");
  }

  // Close the panel and remove orderId from the URL.
  function handleCloseOrderDetails() {
    setManualSelectedOrderId(null);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("orderId");

    const queryString = params.toString();

    router.replace(
      queryString ? `/admin/orders?${queryString}` : "/admin/orders",
      { scroll: false }
    );
  }

  return (
    <>
      {/* Search and Filters */}
      <section className="mb-5 rounded-xl border border-[#E9E1D8] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-[#927B68]" />

          <h2 className="font-serif text-lg text-[#30201F]">
            Search & Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative md:col-span-2 xl:col-span-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, customer or email..."
              aria-label="Search orders"
              className="h-11 w-full rounded-lg border border-[#E9E1D8] bg-[#FCFAF7] pl-10 pr-4 text-sm text-[#30201F] outline-none placeholder:text-gray-400 focus:border-[#927B68]"
            />
          </div>

          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            aria-label="Filter by order status"
            className="h-11 w-full rounded-lg border border-[#E9E1D8] bg-[#FCFAF7] px-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Order Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PROCESSING">Processing</option>
            <option value="SHIPPED">Shipped</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            aria-label="Filter by payment status"
            className="h-11 w-full rounded-lg border border-[#E9E1D8] bg-[#FCFAF7] px-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Payment Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </select>

          <select
            value={fulfilmentStatus}
            onChange={(e) => setFulfilmentStatus(e.target.value)}
            aria-label="Filter by fulfilment status"
            className="h-11 w-full rounded-lg border border-[#E9E1D8] bg-[#FCFAF7] px-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Fulfilment Statuses</option>
            <option value="UNFULFILLED">Unfulfilled</option>
            <option value="PARTIALLY_FULFILLED">
              Partially Fulfilled
            </option>
            <option value="FULFILLED">Fulfilled</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by product category"
            className="h-11 w-full rounded-lg border border-[#E9E1D8] bg-[#FCFAF7] px-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Categories</option>

            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            Showing{" "}
            <span className="font-semibold text-[#30201F]">
              {filteredOrders.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[#30201F]">
              {orders.length}
            </span>{" "}
            orders
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#927B68] hover:text-[#30201F]"
            >
              <RotateCcw size={14} />
              Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-[#E9E1D8] bg-white">
        {filteredOrders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Search size={30} className="mx-auto text-gray-300" />

            <h2 className="mt-4 font-serif text-xl text-[#30201F]">
              No matching orders
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Try changing your search or filters.
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 text-sm font-medium text-[#927B68] hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Fulfilment</th>
                  <th className="px-5 py-4">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EEE7DF]">
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-[#FCFAF7]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        type="button"
                        onClick={() =>
                          setManualSelectedOrderId(order.id)
                        }
                        className="font-medium text-[#927B68] underline-offset-4 hover:text-[#30201F] hover:underline"
                      >
                        {order.orderNumber}
                      </button>
                    </td>

                    <td className="min-w-48 px-5 py-4">
                      <button
                        type="button"
                        onClick={() =>
                          setManualSelectedOrderId(order.id)
                        }
                        className="text-left"
                      >
                        <span className="font-medium text-gray-800 hover:text-[#927B68]">
                          {order.customerName}
                        </span>

                        <span className="mt-1 block text-xs text-gray-500">
                          {order.customerEmail}
                        </span>
                      </button>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {order.itemCount}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-800">
                      ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={order.status} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={order.paymentStatus} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={order.fulfilmentStatus} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Panel */}
      <OrderDetailsPanel
        orderId={selectedOrderId}
        onClose={handleCloseOrderDetails}
        onUpdated={() => router.refresh()}
      />
    </>
  );
}