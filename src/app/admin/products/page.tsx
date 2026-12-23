
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import ProductsTable, {
  type ProductItem,
} from "@/components/admin/ProductsTable";

export const instant = false;

type ProductStats = {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  featuredProducts: number;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

export default async function AdminProductsPage() {
  await requireAdmin();

  const [statsResult, productsResult] = await Promise.all([
    db.query<ProductStats>(`
      SELECT
        COUNT(*)::int AS "totalProducts",
        COUNT(*) FILTER (WHERE "isActive" = true)::int AS "activeProducts",
        COUNT(*) FILTER (WHERE "isActive" = false)::int AS "inactiveProducts",
        COUNT(*) FILTER (WHERE "isFeatured" = true)::int AS "featuredProducts"
      FROM "Product"
    `),

    db.query<ProductItem>(`
      SELECT
        p."id",
        p."name",
        p."sku",
        p."slug",
        c."name" AS "categoryName",
        p."price"::text AS "price",
        p."compareAtPrice"::text AS "compareAtPrice",

        (
          SELECT pi."imageUrl"
          FROM "ProductImage" pi
          WHERE pi."productId" = p."id"
          ORDER BY
            pi."isPrimary" DESC,
            pi."sortOrder" ASC,
            pi."id" ASC
          LIMIT 1
        ) AS "primaryImage",

        COALESCE(
          (
            SELECT SUM(i."quantity" - i."reserved")
            FROM "Inventory" i
            WHERE i."productId" = p."id"
          ),
          0
        )::int AS "availableStock",

        p."isActive",
        p."isFeatured",
        p."isNew",
        p."isBestSeller",
        p."createdAt"

      FROM "Product" p
      LEFT JOIN "Category" c
        ON c."id" = p."categoryId"

      ORDER BY p."createdAt" DESC, p."id" DESC
    `),
  ]);

  const stats = statsResult.rows[0] ?? {
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    featuredProducts: 0,
  };

  const products = productsResult.rows;

  const summaryCards = [
    {
      title: "Total Products",
      value: stats.totalProducts,
      description: "Products in your catalog",
      icon: "📦",
    },
    {
      title: "Active Products",
      value: stats.activeProducts,
      description: "Visible products",
      icon: "🟢",
    },
    {
      title: "Inactive Products",
      value: stats.inactiveProducts,
      description: "Hidden products",
      icon: "⚪",
    },
    {
      title: "Featured Products",
      value: stats.featuredProducts,
      description: "Highlighted products",
      icon: "⭐",
    },
  ];

  return (
    <div className="min-h-screen p-6 md:p-8">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-[#927B68]">
              ADMIN / CATALOG
            </p>

            <h1 className="text-2xl font-semibold tracking-tight text-[#30201F] md:text-3xl">
              Product Management
            </h1>

            <p className="mt-2 text-sm text-[#927B68]">
              Manage your jewellery products, pricing, stock, and visibility.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#E9E1D8] bg-white px-4 py-3">
              <p className="text-xs text-[#927B68]">Catalog Overview</p>
              <p className="mt-1 text-lg font-semibold text-[#30201F]">
                {formatNumber(stats.totalProducts)} Products
              </p>
            </div>

            <Link
              href="/admin/products/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D9B98C] px-5 py-3 text-sm font-semibold text-[#30201F] shadow-sm transition hover:bg-[#CBA879] focus:outline-none focus:ring-2 focus:ring-[#D9B98C] focus:ring-offset-2"
            >
              <span className="text-lg leading-none">+</span>
              Add Product
            </Link>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.title}
            className="rounded-2xl border border-[#E9E1D8] bg-white p-5 transition hover:shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-[#927B68]">
                  {card.title}
                </p>

                <p className="mt-3 text-2xl font-semibold text-[#30201F]">
                  {formatNumber(card.value)}
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF8F5] text-xl">
                {card.icon}
              </div>
            </div>

            <p className="mt-3 text-xs text-[#927B68]">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* Products Table */}
      <ProductsTable products={products} />
    </div>
  );
}
