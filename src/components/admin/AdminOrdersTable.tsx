
"use client";

import { useState } from "react";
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
    UNFULFILLED: "bg-gray-100 text-gray-700",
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
}: {
  orders: Order[];
}) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    null
  );

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-[#E9E1D8] bg-white">
        {orders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="font-serif text-xl text-[#30201F]">
              No orders yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Customer orders will appear here.
            </p>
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
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-[#FCFAF7]"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="font-medium text-[#927B68] underline-offset-4 hover:text-[#30201F] hover:underline"
                      >
                        {order.orderNumber}
                      </button>
                    </td>

                    <td className="min-w-48 px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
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

      <OrderDetailsPanel
        orderId={selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
      />
    </>
  );
}
