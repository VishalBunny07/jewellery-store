"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type Category = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  bannerImage: string | null;
  parentId: number | null;
  isActive: boolean;
  sortOrder: number;
};

type ParentCategory = {
  id: number;
  name: string;
};

export default function EditCategoryPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [categories, setCategories] = useState<ParentCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    image: "",
    bannerImage: "",
    parentId: "",
    isActive: true,
    sortOrder: 0,
  });

  useEffect(() => {
    async function fetchData() {
      try {
        const [categoryResponse, categoriesResponse] = await Promise.all([
          fetch(`/api/admin/categories/${id}`),
          fetch("/api/admin/categories"),
        ]);

        const categoryData = await categoryResponse.json();
        const categoriesData = await categoriesResponse.json();

        if (!categoryResponse.ok || !categoryData.success) {
          setError(categoryData.message || "Failed to fetch category");
          return;
        }

        const category: Category = categoryData.category;

        setFormData({
          name: category.name || "",
          slug: category.slug || "",
          description: category.description || "",
          image: category.image || "",
          bannerImage: category.bannerImage || "",
          parentId: category.parentId
            ? String(category.parentId)
            : "",
          isActive: category.isActive,
          sortOrder: category.sortOrder ?? 0,
        });

        if (categoriesData.success) {
          setCategories(
            (categoriesData.categories || []).filter(
              (item: ParentCategory) => item.id !== category.id
            )
          );
        }
      } catch (error) {
        console.error("Fetch category error:", error);
        setError("Something went wrong while loading category.");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function handleNameChange(value: string) {
    setFormData((prev) => ({
      ...prev,
      name: value,
      slug: generateSlug(value),
    }));
  }

  function handleChange(
    field: keyof typeof formData,
    value: string | boolean | number
  ) {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          parentId: formData.parentId
            ? Number(formData.parentId)
            : null,
          sortOrder: Number(formData.sortOrder),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Failed to update category");
        return;
      }

      router.push("/admin/categories");
      router.refresh();
    } catch (error) {
      console.error("Update category error:", error);
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-sm text-gray-500">
        Loading category...
      </div>
    );
  }

  if (error && !formData.name) {
    return (
      <div className="space-y-4 p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>

        <Link
          href="/admin/categories"
          className="text-sm font-medium text-gray-700 underline"
        >
          Back to Categories
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Edit Category
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Update category details and settings.
          </p>
        </div>

        <Link
          href="/admin/categories"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back to Categories
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        {/* Basic Information */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Basic Information
          </h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Rings"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Slug *
            </label>
            <input
              type="text"
              required
              value={formData.slug}
              onChange={(e) =>
                handleChange("slug", generateSlug(e.target.value))
              }
              placeholder="e.g. rings"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
            <p className="mt-1 text-xs text-gray-500">
              Used in the category URL.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              rows={4}
              value={formData.description}
              onChange={(e) =>
                handleChange("description", e.target.value)
              }
              placeholder="Enter category description..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>
        </section>

        {/* Images */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Category Images
          </h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Category Image URL
            </label>
            <input
              type="text"
              value={formData.image}
              onChange={(e) => handleChange("image", e.target.value)}
              placeholder="/images/categories/rings/ring-02.webp"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Banner Image URL
            </label>
            <input
              type="text"
              value={formData.bannerImage}
              onChange={(e) =>
                handleChange("bannerImage", e.target.value)
              }
              placeholder="/images/categories/rings/ring-01.webp"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
            <p className="mt-1 text-xs text-gray-500">
              Use image 01 for the category banner.
            </p>
          </div>
        </section>

        {/* Settings */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Category Settings
          </h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Parent Category
            </label>
            <select
              value={formData.parentId}
              onChange={(e) =>
                handleChange("parentId", e.target.value)
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            >
              <option value="">None (Main Category)</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Sort Order
            </label>
            <input
              type="number"
              min={0}
              value={formData.sortOrder}
              onChange={(e) =>
                handleChange("sortOrder", Number(e.target.value))
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
            />
          </div>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) =>
                handleChange("isActive", e.target.checked)
              }
              className="h-4 w-4 rounded border-gray-300 accent-gray-900"
            />
            <span className="text-sm font-medium text-gray-700">
              Active Category
            </span>
          </label>
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 sm:flex-row sm:justify-end">
          <Link
            href="/admin/categories"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving..." : "Update Category"}
          </button>
        </div>
      </form>
    </div>
  );
}