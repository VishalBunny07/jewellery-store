import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import CustomersTable from "@/components/admin/CustomersTable";

export const instant = false;

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  createdAt: Date;
  totalOrders: number;
};

export default async function AdminCustomersPage() {
  await requireAdmin();

  const result = await db.query<Customer>(`
    SELECT
      u."id"::text AS "id",
      u."name",
      u."email",
      u."phone",
      u."status",
      u."createdAt",
      COUNT(o."id")::int AS "totalOrders"
    FROM "User" u
    LEFT JOIN "Order" o ON o."userId" = u."id"
    WHERE u."role" = 'CUSTOMER'
    GROUP BY u."id"
    ORDER BY u."createdAt" DESC
  `);

  const customers = result.rows;

  const totalCustomers = customers.length;
  const activeCustomers = customers.filter(
    (customer) => customer.status === "ACTIVE"
  ).length;
  const inactiveCustomers = customers.filter(
    (customer) => customer.status === "INACTIVE"
  ).length;

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#927B68]">Store Management</p>
          <h1 className="mt-1 font-serif text-3xl text-[#30201F]">
            Customers
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            View customer profiles, order history, and saved addresses.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="rounded-lg border border-[#E9E1D8] bg-white px-5 py-3">
            <p className="text-xs text-gray-500">Total Customers</p>
            <p className="mt-1 text-xl font-semibold text-[#30201F]">
              {totalCustomers}
            </p>
          </div>

          <div className="rounded-lg border border-[#E9E1D8] bg-white px-5 py-3">
            <p className="text-xs text-gray-500">Active</p>
            <p className="mt-1 text-xl font-semibold text-green-700">
              {activeCustomers}
            </p>
          </div>

          <div className="rounded-lg border border-[#E9E1D8] bg-white px-5 py-3">
            <p className="text-xs text-gray-500">Inactive</p>
            <p className="mt-1 text-xl font-semibold text-gray-600">
              {inactiveCustomers}
            </p>
          </div>
        </div>
      </div>

      <CustomersTable customers={customers} />
    </div>
  );
}