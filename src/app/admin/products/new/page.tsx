
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import ProductForm from "@/components/admin/ProductForm";

export const instant = false;

type CategoryOption = {
  id: number;
  name: string;
};

export default async function NewProductPage() {
  await requireAdmin();

  const categoriesResult = await db.query<CategoryOption>(`
    SELECT
      "id",
      "name"
    FROM "Category"
    WHERE "isActive" = true
    ORDER BY "sortOrder" ASC, "name" ASC
  `);

  const categories = categoriesResult.rows;

  return (
    <div className="min-h-screen p-6 md:p-8">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/admin/products"
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-[#927B68] transition hover:text-[#30201F]"
        >
          <span>←</span>
          Back to Products
        </Link>

        <div>
          <p className="mb-2 text-sm font-medium text-[#927B68]">
            ADMIN / CATALOG / NEW PRODUCT
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#30201F] md:text-3xl">
            Add New Product
          </h1>

          <p className="mt-2 text-sm text-[#927B68]">
            Add a new jewellery product to your store catalog.
          </p>
        </div>
      </div>

      {/* Form */}
      <ProductForm categories={categories} />
    </div>
  );
}
