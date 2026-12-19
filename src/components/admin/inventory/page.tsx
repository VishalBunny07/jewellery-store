
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import InventoryTable, {
  type InventoryItem,
} from "@/components/admin/InventoryTable";

export const instant = false;

type InventoryStats = {
  totalSkus: number;
  totalQuantity: number;
  totalReserved: number;
  lowStockItems: number;
  outOfStockItems: number;
};

export default async function AdminInventoryPage() {
  await requireAdmin();

  const [statsResult, inventoryResult] = await Promise.all([
    db.query<InventoryStats>(`
      SELECT
        COUNT(DISTINCT i."productId")::int AS "totalSkus",
        COALESCE(SUM(i."quantity"), 0)::int AS "totalQuantity",
        COALESCE(SUM(i."reserved"), 0)::int AS "totalReserved",
        COUNT(*) FILTER (
          WHERE (i."quantity" - i."reserved") <= i."reorderLevel"
            AND (i."quantity" - i."reserved") > 0
        )::int AS "lowStockItems",
        COUNT(*) FILTER (
          WHERE (i."quantity" - i."reserved") <= 0
        )::int AS "outOfStockItems"
      FROM "Inventory" i
      INNER JOIN "Product" p ON p."id" = i."productId"
      WHERE p."isActive" = true
    `),

    db.query<InventoryItem>(`
      SELECT
        i."id",
        i."productId",
        p."name" AS "productName",
        p."sku",
        c."name" AS "categoryName",
        p."price"::text AS "price",
        i."quantity",
        i."reserved",
        i."reorderLevel",
        i."location",
        i."sourceCode",
        i."sourceType",
        i."updatedAt"
      FROM "Inventory" i
      INNER JOIN "Product" p ON p."id" = i."productId"
      LEFT JOIN "Category" c ON c."id" = p."categoryId"
      WHERE p."isActive" = true
      ORDER BY
        (i."quantity" - i."reserved") ASC,
        p."name" ASC
    `),
  ]);

  const stats = statsResult.rows[0];
  const inventory = inventoryResult.rows;

  const cards = [
    {
      label: "Total SKUs",
      value: stats.totalSkus.toLocaleString("en-IN"),
    },
    {
      label: "Physical Stock",
      value: stats.totalQuantity.toLocaleString("en-IN"),
    },
    {
      label: "Reserved Stock",
      value: stats.totalReserved.toLocaleString("en-IN"),
    },
    {
      label: "Low Stock Items",
      value: stats.lowStockItems.toLocaleString("en-IN"),
    },
    {
      label: "Out of Stock",
      value: stats.outOfStockItems.toLocaleString("en-IN"),
    },
  ];

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <p className="text-sm text-[#927B68]">Admin Panel</p>

        <h1 className="mt-1 font-serif text-3xl text-[#30201F]">
          Inventory Management
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Monitor product stock, reservations, and availability.
        </p>
      </div>

      {/* Inventory Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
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

      {/* Interactive Inventory Table */}
      <InventoryTable inventory={inventory} />
    </div>
  );
}
