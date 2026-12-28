"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export type CategoryItem = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  bannerImage: string | null;
  parentId: number | null;
  parentName: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  childrenCount: number;
  createdAt: string | Date;
};

type CategoriesTableProps = {
  categories: CategoryItem[];
};

const PAGE_SIZE = 10;

export default function CategoriesTable({
  categories,
}: CategoriesTableProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("sort-order");
  const [page, setPage] = useState(1);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query) ||
        (category.parentName ?? "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && category.isActive) ||
        (statusFilter === "inactive" && !category.isActive);

      const matchesType =
        typeFilter === "all" ||
        (typeFilter === "parent" && category.parentId === null) ||
        (typeFilter === "subcategory" && category.parentId !== null);

      return matchesSearch && matchesStatus && matchesType;
    });

    return result.sort((a, b) => {
      switch (sortBy) {
        case "name-asc":
          return a.name.localeCompare(b.name);

        case "name-desc":
          return b.name.localeCompare(a.name);

        case "products-high":
          return b.productCount - a.productCount;

        case "products-low":
          return a.productCount - b.productCount;

        case "sort-order":
        default:
          return (
            a.sortOrder - b.sortOrder ||
            a.name.localeCompare(b.name)
          );
      }
    });
  }, [categories, search, statusFilter, typeFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedCategories = filteredCategories.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function resetPage() {
    setPage(1);
  }

  function editCategory(categoryId: number) {
    router.push(`/admin/categories/${categoryId}/edit`);
  }

  async function deleteCategory(category: CategoryItem) {
    if (category.productCount > 0) {
      alert(
        "This category contains products. Reassign or remove the products before deleting this category."
      );
      return;
    }

    if (category.childrenCount > 0) {
      alert(
        "This category contains subcategories. Reassign or remove the subcategories before deleting this category."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${category.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/admin/categories/${category.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to delete category."
        );
      }

      alert("Category deleted successfully.");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while deleting the category."
      );
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E9E1D8] bg-white">
      {/* Filters */}
      <div className="flex flex-col gap-4 border-b border-[#E9E1D8] p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#30201F]">
              All Categories
            </h2>

            <p className="mt-1 text-sm text-[#927B68]">
              {filteredCategories.length} categor
              {filteredCategories.length !== 1 ? "ies" : "y"} found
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
              placeholder="Search name, slug or parent..."
              className="w-full rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none transition focus:border-[#927B68] sm:w-64"
            />

            <select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                resetPage();
              }}
              className="rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-2.5 text-sm outline-none focus:border-[#927B68]"
            >
              <option value="all">All Types</option>
              <option value="parent">Parent Categories</option>
              <option value="subcategory">Subcategories</option>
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
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#927B68]">
            Filter and organize your jewellery categories.
          </p>

          <select
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              resetPage();
            }}
            className="rounded-lg border border-[#E9E1D8] bg-white px-3 py-2 text-sm outline-none focus:border-[#927B68]"
          >
            <option value="sort-order">Sort Order</option>
            <option value="name-asc">Name: A to Z</option>
            <option value="name-desc">Name: Z to A</option>
            <option value="products-high">Products: High to Low</option>
            <option value="products-low">Products: Low to High</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-225 text-left">
          <thead className="bg-[#FAF8F5]">
            <tr className="text-xs font-semibold uppercase tracking-wide text-[#927B68]">
              <th className="px-5 py-4">Category</th>
              <th className="px-5 py-4">Parent Category</th>
              <th className="px-5 py-4">Products</th>
              <th className="px-5 py-4">Subcategories</th>
              <th className="px-5 py-4">Sort Order</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F0EAE3]">
            {paginatedCategories.map((category) => (
              <tr
                key={category.id}
                className="transition hover:bg-[#FAF8F5]"
              >
                {/* Category */}
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E9E1D8] bg-[#FAF8F5]">
                      {category.image ? (
                        <Image
                          src={category.image}
                          alt={category.name}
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
                        {category.name}
                      </p>

                      <p className="mt-1 max-w-xs truncate text-xs text-[#927B68]">
                        /{category.slug}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Parent Category */}
                <td className="px-5 py-4">
                  <span className="text-sm text-[#51433B]">
                    {category.parentName || "Main Category"}
                  </span>
                </td>

                {/* Products */}
                <td className="px-5 py-4">
                  <span className="text-sm font-medium text-[#30201F]">
                    {category.productCount}
                  </span>
                </td>

                {/* Subcategories */}
                <td className="px-5 py-4">
                  <span className="text-sm font-medium text-[#30201F]">
                    {category.childrenCount}
                  </span>
                </td>

                {/* Sort Order */}
                <td className="px-5 py-4">
                  <span className="text-sm text-[#51433B]">
                    {category.sortOrder}
                  </span>
                </td>

                {/* Status */}
                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                      category.isActive
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {category.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {/* Actions */}
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => editCategory(category.id)}
                      className="rounded-lg border border-[#E9E1D8] px-3 py-2 text-xs font-medium text-[#51433B] transition hover:bg-[#FAF8F5]"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteCategory(category)}
                      className="rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {paginatedCategories.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-16 text-center">
                  <p className="text-sm font-medium text-[#30201F]">
                    No categories found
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
          {filteredCategories.length === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1}{" "}
          to{" "}
          {Math.min(
            currentPage * PAGE_SIZE,
            filteredCategories.length
          )}{" "}
          of {filteredCategories.length} categories
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() =>
              setPage((previous) => Math.max(1, previous - 1))
            }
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
              setPage((previous) =>
                Math.min(totalPages, previous + 1)
              )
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