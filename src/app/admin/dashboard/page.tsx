
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";

export const instant = false;

type DashboardStats = {
  totalOrders: number;
  pendingOrders: number;
  totalCustomers: number;
  totalOrderValue: string;
};

type RecentOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  totalAmount: string;
  status: string;
  paymentStatus: string;
  createdAt: Date;
};

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  const [statsResult, recentOrdersResult] = await Promise.all([
    db.query<DashboardStats>(`
      SELECT
        (SELECT COUNT(*) FROM "Order")::int AS "totalOrders",
        (SELECT COUNT(*) FROM "Order"
          WHERE "status" = 'PENDING')::int AS "pendingOrders",
        (SELECT COUNT(*) FROM "User"
          WHERE "role" = 'CUSTOMER')::int AS "totalCustomers",
        COALESCE(
          (SELECT SUM("totalAmount") FROM "Order"
            WHERE "status" <> 'CANCELLED'),
          0
        )::text AS "totalOrderValue"
    `),

    db.query<RecentOrder>(`
      SELECT
        o."id"::text AS "id",
        o."orderNumber",
        u."name" AS "customerName",
        o."totalAmount"::text AS "totalAmount",
        o."status",
        o."paymentStatus",
        o."createdAt"
      FROM "Order" o
      INNER JOIN "User" u ON u."id" = o."userId"
      ORDER BY o."createdAt" DESC
      LIMIT 5
    `),
  ]);

  const stats = statsResult.rows[0];
  const recentOrders = recentOrdersResult.rows;

  const cards = [
    {
      label: "Total Orders",
      value: stats.totalOrders.toLocaleString("en-IN"),
    },
    {
      label: "Pending Orders",
      value: stats.pendingOrders.toLocaleString("en-IN"),
    },
    {
      label: "Total Customers",
      value: stats.totalCustomers.toLocaleString("en-IN"),
    },
    {
      label: "Total Order Value",
      value: `₹${Number(stats.totalOrderValue).toLocaleString("en-IN")}`,
    },
  ];

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <p className="text-sm text-[#927B68]">Welcome back, {admin.name}</p>
        <h1 className="mt-1 font-serif text-3xl text-[#30201F]">
          Dashboard Overview
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Here`s what`s happening with your jewellery store.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-[#E9E1D8] bg-white p-5"
          >
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="mt-3 text-2xl font-semibold text-[#30201F]">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-8 overflow-hidden rounded-xl border border-[#E9E1D8] bg-white">
        <div className="border-b border-[#EEE7DF] px-6 py-5">
          <h2 className="font-serif text-xl text-[#30201F]">
            Recent Orders
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Your latest five customer orders.
          </p>
        </div>

        {recentOrders.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">
            No orders have been placed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-4">Order</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Order Status</th>
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EEE7DF]">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-[#30201F]">
                      {order.orderNumber}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-600">
                      {order.customerName}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-700">
                      ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      {order.status}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      {order.paymentStatus}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
