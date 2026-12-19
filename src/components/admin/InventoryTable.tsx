
"use client";

import { useMemo, useState } from "react";

export type InventoryItem = {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  categoryName: string | null;
  price: string;
  quantity: number;
  reserved: number;
  reorderLevel: number;
  location: string;
  sourceCode: string;
  sourceType: string;
  updatedAt: Date;
};

type InventoryTableProps = {
  inventory: InventoryItem[];
};

type StockFilter = "ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
type SortOrder = "LOW_TO_HIGH" | "HIGH_TO_LOW";

export default function InventoryTable({ inventory }: InventoryTableProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState<StockFilter>("ALL");
  const [sortOrder, setSortOrder] = useState<SortOrder>("LOW_TO_HIGH");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          inventory.map((item) => item.categoryName ?? "Uncategorized")
        )
      ).sort((a, b) => a.localeCompare(b)),
    [inventory]
  );

  const filteredInventory = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return inventory
      .filter((item) => {
        const available = item.quantity - item.reserved;
        const itemCategory = item.categoryName ?? "Uncategorized";

        const matchesSearch =
          item.productName.toLowerCase().includes(searchTerm) ||
          item.sku.toLowerCase().includes(searchTerm);

        const matchesCategory =
          categoryFilter === "ALL" || itemCategory === categoryFilter;

        let matchesStockFilter = true;

        if (stockFilter === "IN_STOCK") {
          matchesStockFilter = available > item.reorderLevel;
        } else if (stockFilter === "LOW_STOCK") {
          matchesStockFilter =
            available > 0 && available <= item.reorderLevel;
        } else if (stockFilter === "OUT_OF_STOCK") {
          matchesStockFilter = available <= 0;
        }

        return matchesSearch && matchesCategory && matchesStockFilter;
      })
      .sort((a, b) => {
        const availableA = a.quantity - a.reserved;
        const availableB = b.quantity - b.reserved;

        return sortOrder === "LOW_TO_HIGH"
          ? availableA - availableB
          : availableB - availableA;
      });
  }, [inventory, search, categoryFilter, stockFilter, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredInventory.length / pageSize)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredInventory.length);

  const paginatedInventory = filteredInventory.slice(startIndex, endIndex);

  function resetPage() {
    setCurrentPage(1);
  }

  function getPageNumbers() {
    const pages: (number | string)[] = [];

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else if (safeCurrentPage <= 4) {
      pages.push(1, 2, 3, 4, 5, "...", totalPages);
    } else if (safeCurrentPage >= totalPages - 3) {
      pages.push(
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages
      );
    } else {
      pages.push(
        1,
        "...",
        safeCurrentPage - 1,
        safeCurrentPage,
        safeCurrentPage + 1,
        "...",
        totalPages
      );
    }

    return pages;
  }

  function resetFilters() {
    setSearch("");
    setCategoryFilter("ALL");
    setStockFilter("ALL");
    setSortOrder("LOW_TO_HIGH");
    setPageSize(10);
    setCurrentPage(1);
  }

  return (
    <section className="mt-8 overflow-hidden rounded-xl border border-[#E9E1D8] bg-white">
      {/* Header and Filters */}
      <div className="border-b border-[#EEE7DF] px-6 py-5">
        <h2 className="font-serif text-xl text-[#30201F]">
          Product Inventory
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Current stock levels and product availability.
        </p>

        {/* Search and Filters */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {/* Search */}
          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              resetPage();
            }}
            placeholder="Search product name or SKU..."
            aria-label="Search product name or SKU"
            className="w-full rounded-lg border border-[#E9E1D8] bg-white px-4 py-3 text-sm text-[#30201F] outline-none transition focus:border-[#927B68] focus:ring-2 focus:ring-[#927B68]/10"
          />

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(event) => {
              setCategoryFilter(event.target.value);
              resetPage();
            }}
            aria-label="Filter by category"
            className="w-full rounded-lg border border-[#E9E1D8] bg-white px-4 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Categories</option>

            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          {/* Stock Status Filter */}
          <select
            value={stockFilter}
            onChange={(event) => {
              setStockFilter(event.target.value as StockFilter);
              resetPage();
            }}
            aria-label="Filter by stock status"
            className="w-full rounded-lg border border-[#E9E1D8] bg-white px-4 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="ALL">All Stock Statuses</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="LOW_STOCK">Low Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </select>

          {/* Sort Order */}
          <select
            value={sortOrder}
            onChange={(event) => {
              setSortOrder(event.target.value as SortOrder);
              resetPage();
            }}
            aria-label="Sort by available stock"
            className="w-full rounded-lg border border-[#E9E1D8] bg-white px-4 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value="LOW_TO_HIGH">
              Available Stock: Low to High
            </option>
            <option value="HIGH_TO_LOW">
              Available Stock: High to Low
            </option>
          </select>
        </div>

        {/* Results Count and Reset */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            Showing {filteredInventory.length === 0 ? 0 : startIndex + 1}–
            {endIndex} of {filteredInventory.length} records
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[#927B68] transition hover:text-[#30201F]"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      {paginatedInventory.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-gray-500">
          No inventory records match your search or filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F5] text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Quantity</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Reorder Level</th>
                <th className="px-4 py-3">Stock Status</th>
                <th className="px-4 py-3">Location</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#EEE7DF]">
              {paginatedInventory.map((item) => {
                const available = item.quantity - item.reserved;

                let stockStatus = "In Stock";
                let statusClass =
                  "bg-green-50 text-green-700 border-green-200";

                if (available <= 0) {
                  stockStatus = "Out of Stock";
                  statusClass = "bg-red-50 text-red-700 border-red-200";
                } else if (available <= item.reorderLevel) {
                  stockStatus = "Low Stock";
                  statusClass = "bg-amber-50 text-amber-700 border-amber-200";
                }

                return (
                  <tr key={item.id} className="hover:bg-[#FAF8F5]">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-[#30201F]">
                      {item.productName}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {item.sku}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {item.categoryName ?? "Uncategorized"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      ₹{Number(item.price).toLocaleString("en-IN")}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      {item.quantity}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      {item.reserved}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#30201F]">
                      {available}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {item.reorderLevel}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${statusClass}`}
                      >
                        {stockStatus}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {item.location || "Main Warehouse"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EEE7DF] bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <select
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              resetPage();
            }}
            aria-label="Select rows per page"
            className="rounded-lg border border-[#E9E1D8] bg-white px-3 py-2 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
          >
            <option value={10}>10 / Page</option>
            <option value={20}>20 / Page</option>
            <option value={50}>50 / Page</option>
            <option value={100}>100 / Page</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={safeCurrentPage === 1}
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            className="rounded-lg border border-[#E9E1D8] px-3 py-2 text-sm text-[#30201F] transition hover:bg-[#FAF8F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          {getPageNumbers().map((page, index) =>
            typeof page === "number" ? (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`min-w-9 rounded-lg border px-3 py-2 text-sm transition ${
                  safeCurrentPage === page
                    ? "border-[#927B68] bg-[#D9B98C] text-[#30201F]"
                    : "border-[#E9E1D8] text-[#30201F] hover:bg-[#FAF8F5]"
                }`}
              >
                {page}
              </button>
            ) : (
              <span
                key={`ellipsis-${index}`}
                className="px-2 text-sm text-gray-400"
              >
                ...
              </span>
            )
          )}

          <button
            type="button"
            disabled={safeCurrentPage === totalPages}
            onClick={() =>
              setCurrentPage((page) => Math.min(totalPages, page + 1))
            }
            className="rounded-lg border border-[#E9E1D8] px-3 py-2 text-sm text-[#30201F] transition hover:bg-[#FAF8F5] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
