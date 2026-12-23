import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import ProductEditForm from "@/components/admin/ProductEditForm";

export const instant = false;

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();

  const [productResult, categoriesResult] = await Promise.all([
    db.query(`
      SELECT p."id",p."name",p."slug",p."sku",p."description",p."shortDescription",
        p."categoryId",p."price"::text AS "price",p."compareAtPrice"::text AS "compareAtPrice",
        p."costPrice"::text AS "costPrice",p."material",p."metalType",p."purity",
        p."weight"::text AS "weight",p."gender",p."occasion",p."isActive",p."isFeatured",
        p."isNew",p."isBestSeller",
        COALESCE((SELECT SUM(i."quantity") FROM "Inventory" i WHERE i."productId"=p."id"),0)::int AS "quantity",
        COALESCE((SELECT SUM(i."reserved") FROM "Inventory" i WHERE i."productId"=p."id"),0)::int AS "reserved",
        COALESCE((SELECT MAX(i."reorderLevel") FROM "Inventory" i WHERE i."productId"=p."id"),0)::int AS "reorderLevel",
        COALESCE((SELECT json_agg(json_build_object('id',pi."id",'imageUrl',pi."imageUrl",'altText',pi."altText",'sortOrder',pi."sortOrder",'isPrimary',pi."isPrimary") ORDER BY pi."isPrimary" DESC,pi."sortOrder",pi."id") FROM "ProductImage" pi WHERE pi."productId"=p."id"),'[]'::json) AS "images"
      FROM "Product" p WHERE p."id"=$1 LIMIT 1
    `,[id]),
    db.query(`SELECT "id","name" FROM "Category" WHERE "isActive"=true ORDER BY "sortOrder","name"`),
  ]);

  const product = productResult.rows[0];
  if (!product) notFound();

  return (
    <main className="min-h-screen p-6 md:p-8">
      <div className="mb-6">
        <Link href="/admin/products" className="text-sm font-medium text-[#927B68] hover:text-[#30201F]">
          ← Back to Products
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#927B68]">ADMIN / CATALOG / EDIT PRODUCT</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#30201F] md:text-3xl">
              {product.name}
            </h1>
            <p className="mt-1 text-sm text-[#927B68]">Edit product information, pricing, stock, and visibility.</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${product.isActive ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
            {product.isActive ? "Active" : "Inactive"}
          </span>
        </div>
      </div>
      <ProductEditForm product={product} categories={categoriesResult.rows} />
    </main>
  );
}
