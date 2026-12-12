import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import AdminOrdersTable from "@/components/admin/AdminOrdersTable";

export const instant = false;

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalAmount: string;
  status: string;
  paymentStatus: string;
  fulfilmentStatus: string;
  createdAt: Date;
  itemCount: number;
  categories: string[];
};

export default async function AdminOrdersPage() {
  await requireAdmin();

  const result = await db.query<Order>(`
    SELECT
      o."id"::text AS "id",
      o."orderNumber",
      u."name" AS "customerName",
      u."email" AS "customerEmail",
      o."totalAmount"::text AS "totalAmount",
      o."status",
      o."paymentStatus",
      o."fulfilmentStatus",
      o."createdAt",
      COUNT(DISTINCT oi."id")::int AS "itemCount",
      COALESCE(
        ARRAY_AGG(DISTINCT c."name") FILTER (WHERE c."id" IS NOT NULL),
        ARRAY[]::text[]
      ) AS "categories"
    FROM "Order" o
    INNER JOIN "User" u ON u."id" = o."userId"
    LEFT JOIN "OrderItem" oi ON oi."orderId" = o."id"
    LEFT JOIN "Product" p ON p."id" = oi."productId"
    LEFT JOIN "Category" c ON c."id" = p."categoryId"
    GROUP BY o."id", u."id"
    ORDER BY o."createdAt" DESC
  `);

  const orders = result.rows;

  // Fetch all active categories independently of order history.
  const categoryResult = await db.query<{ name: string }>(`
    SELECT "name"
    FROM "Category"
    WHERE "isActive" = true
    ORDER BY "sortOrder" ASC, "name" ASC
  `);

  const allCategories = categoryResult.rows.map((category) => category.name);

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#927B68]">Store Management</p>
          <h1 className="mt-1 font-serif text-3xl text-[#30201F]">Orders</h1>
          <p className="mt-2 text-sm text-gray-500">View and manage all customer orders.</p>
        </div>
        <div className="rounded-lg border border-[#E9E1D8] bg-white px-5 py-3">
          <p className="text-xs text-gray-500">Total Orders</p>
          <p className="mt-1 text-xl font-semibold text-[#30201F]">{orders.length}</p>
        </div>
      </div>
      <AdminOrdersTable orders={orders} allCategories={allCategories} />
    </div>
  );
}
