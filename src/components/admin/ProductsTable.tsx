
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export type ProductItem = {
  id: number;
  name: string;
  sku: string;
  slug: string;
  categoryName: string | null;
  price: string;
  compareAtPrice: string | null;
  primaryImage: string | null;
  availableStock: number;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  createdAt: string | Date;
};

type ProductsTableProps = {
  products: ProductItem[];
};

const PAGE_SIZE = 10;

const currency = (value: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export default function ProductsTable({ products }: ProductsTableProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((product) => product.categoryName)
            .filter((category): category is string => Boolean(category))
        )
      ).sort((a, b) => a.localeCompare(b)),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.slug.toLowerCase().includes(query);

      const matchesCategory =
        categoryFilter === "all" ||
        product.categoryName === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && product.isActive) ||
        (statusFilter === "inactive" && !product.isActive) ||
        (statusFilter === "featured" && product.isFeatured) ||
        (statusFilter === "out-of-stock" && product.availableStock <= 0) ||
        (statusFilter === "low-stock" &&
          product.availableStock > 0 &&
          product.availableStock <= 5);

      return matchesSearch && matchesCategory && matchesStatus;
    });

    return result.sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "price-low":
          return Number(a.price) - Number(b.price);
        case "price-high":
          return Number(b.price) - Number(a.price);
        case "stock-low":
          return a.availableStock - b.availableStock;
        case "newest":
        default:
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          );
      }
    });
  }, [products, search, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const resetPage = () => setPage(1);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E9E1D8] bg-white">
      {/* Filters */}
      <div className="flex flex-col gap-4 border-b border-[#E9E1D8] p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#30201F]">
              All Products
            </h2>
            <p className="mt-1 text-sm text-[#927B68]">
              {filteredProducts.length} product
              {filteredProducts.length !== 1 ? "s" : ""} found
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Search name, SKU or slug..."
              className="w-full rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none transition focus:border-[#927B68] sm:w-64"
            />

            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                resetPage();
              }}
              className="rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#927B68]"
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                resetPage();
              }}
              className="rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#927B68]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="featured">Featured</option>
              <option value="low-stock">Low Stock</option>
              <option value="out-of-stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#927B68]">
            Filter and manage your jewellery product catalog.
          </p>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              resetPage();
            }}
            className="rounded-lg border border-[#E9E1D8] bg-white px-3 py-2 text-sm outline-none focus:border-[#927B68]"
          >
            <option value="newest">Newest First</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="name-desc">Name: Z to A</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="stock-low">Stock: Low to High</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-225 text-left">
          <thead className="bg-[#FAF8F5]">
            <tr className="text-xs font-semibold uppercase tracking-wide text-[#927B68]">
              <th className="px-5 py-4">Product</th>
              <th className="px-5 py-4">Category</th>
              <th className="px-5 py-4">Price</th>
              <th className="px-5 py-4">Available Stock</th>
              <th className="px-5 py-4">Labels</th>
              <th className="px-5 py-4">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F0EAE3]">
            {paginatedProducts.map((product) => (
              <tr
                key={product.id}
                role="link"
                tabIndex={0}
                aria-label={`Edit ${product.name}`}
                onClick={() => router.push(`/admin/products/${product.id}`)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    router.push(`/admin/products/${product.id}`);
                  }
                }}
                className="cursor-pointer transition hover:bg-[#FAF8F5] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#D9B98C]"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E9E1D8] bg-[#FAF8F5]">
                      {product.primaryImage ? (
                        <Image
                          src={product.primaryImage}
                          alt={product.name}
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-[#927B68]">
                          No Image
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="max-w-xs truncate text-sm font-semibold text-[#30201F]">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-[#927B68]">
                        SKU: {product.sku}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span className="text-sm text-[#51433B]">
                    {product.categoryName || "Uncategorized"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[#30201F]">
                      {currency(product.price)}
                    </p>
                    {product.compareAtPrice &&
                      Number(product.compareAtPrice) > Number(product.price) && (
                        <p className="mt-1 text-xs text-[#927B68] line-through">
                          {currency(product.compareAtPrice)}
                        </p>
                      )}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`text-sm font-medium ${
                      product.availableStock <= 0
                        ? "text-red-600"
                        : product.availableStock <= 5
                          ? "text-amber-600"
                          : "text-emerald-700"
                    }`}
                  >
                    {product.availableStock}
                  </span>

                  {product.availableStock <= 0 && (
                    <p className="mt-1 text-xs text-red-500">Out of stock</p>
                  )}

                  {product.availableStock > 0 &&
                    product.availableStock <= 5 && (
                      <p className="mt-1 text-xs text-amber-600">Low stock</p>
                    )}
                </td>

                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-1.5">
                    {product.isFeatured && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                        Featured
                      </span>
                    )}
                    {product.isNew && (
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                        New
                      </span>
                    )}
                    {product.isBestSeller && (
                      <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700">
                        Bestseller
                      </span>
                    )}
                    {!product.isFeatured &&
                      !product.isNew &&
                      !product.isBestSeller && (
                        <span className="text-xs text-[#B4A496]">—</span>
                      )}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                      product.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {product.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}

            {paginatedProducts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-16 text-center">
                  <p className="text-sm font-medium text-[#30201F]">
                    No products found
                  </p>
                  <p className="mt-1 text-xs text-[#927B68]">
                    Try changing your search or filters.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-3 border-t border-[#E9E1D8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#927B68]">
          Showing{" "}
          {filteredProducts.length === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1}{" "}
          to {Math.min(currentPage * PAGE_SIZE, filteredProducts.length)} of{" "}
          {filteredProducts.length} products
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => setPage((previous) => Math.max(1, previous - 1))}
            className="rounded-lg border border-[#E9E1D8] px-3 py-2 text-sm text-[#51433B] transition hover:bg-[#FAF8F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          <span className="px-2 text-sm text-[#30201F]">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() =>
              setPage((previous) => Math.min(totalPages, previous + 1))
            }
            className="rounded-lg border border-[#E9E1D8] px-3 py-2 text-sm text-[#51433B] transition hover:bg-[#FAF8F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
