import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import CategoriesTable, {
  type CategoryItem,
}from "@/components/admin/CategoriesTable";

export const instant = false;

type CategoryStats = {
  totalCategories: number;
  activeCategories: number;
  inactiveCategories: number;
  parentCategories: number;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

export default async function AdminCategoriesPage() {
  await requireAdmin();

  const [statsResult, categoriesResult] = await Promise.all([
    db.query<CategoryStats>(`
      SELECT
        COUNT(*)::int AS "totalCategories",
        COUNT(*) FILTER (WHERE "isActive" = true)::int AS "activeCategories",
        COUNT(*) FILTER (WHERE "isActive" = false)::int AS "inactiveCategories",
        COUNT(*) FILTER (WHERE "parentId" IS NULL)::int AS "parentCategories"
      FROM "Category"
    `),

    db.query<CategoryItem>(`
      SELECT
        c."id",
        c."name",
        c."slug",
        c."description",
        c."image",
        c."bannerImage",
        c."parentId",
        parent."name" AS "parentName",
        c."isActive",
        c."sortOrder",
        c."createdAt",

        (
          SELECT COUNT(*)::int
          FROM "Product" p
          WHERE p."categoryId" = c."id"
        ) AS "productCount",

        (
          SELECT COUNT(*)::int
          FROM "Category" child
          WHERE child."parentId" = c."id"
        ) AS "childrenCount"

      FROM "Category" c
      LEFT JOIN "Category" parent
        ON parent."id" = c."parentId"

      ORDER BY c."sortOrder" ASC, c."name" ASC, c."id" ASC
    `),
  ]);

  const stats = statsResult.rows[0] ?? {
    totalCategories: 0,
    activeCategories: 0,
    inactiveCategories: 0,
    parentCategories: 0,
  };

  const categories = categoriesResult.rows;

  const summaryCards = [
    {
      title: "Total Categories",
      value: stats.totalCategories,
      description: "Categories in your catalog",
      icon: "🗂️",
    },
    {
      title: "Active Categories",
      value: stats.activeCategories,
      description: "Visible categories",
      icon: "🟢",
    },
    {
      title: "Inactive Categories",
      value: stats.inactiveCategories,
      description: "Hidden categories",
      icon: "⚪",
    },
    {
      title: "Parent Categories",
      value: stats.parentCategories,
      description: "Main category groups",
      icon: "📁",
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
              Category Management
            </h1>

            <p className="mt-2 text-sm text-[#927B68]">
              Organize jewellery categories, subcategories, images, and visibility.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl border border-[#E9E1D8] bg-white px-4 py-3">
              <p className="text-xs text-[#927B68]">Catalog Overview</p>
              <p className="mt-1 text-lg font-semibold text-[#30201F]">
                {formatNumber(stats.totalCategories)} Categories
              </p>
            </div>

            <Link
              href="/admin/categories/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D9B98C] px-5 py-3 text-sm font-semibold text-[#30201F] shadow-sm transition hover:bg-[#CBA879] focus:outline-none focus:ring-2 focus:ring-[#D9B98C] focus:ring-offset-2"
            >
              <span className="text-lg leading-none">+</span>
              Add Category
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

      {/* Categories Table */}
      <CategoriesTable categories={categories} />
    </div>
  );
}