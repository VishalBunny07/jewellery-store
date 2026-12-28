"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";

type Category = {
  id: number;
  name: string;
  parentId: number | null;
};

export default function NewCategoryPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [categoryImage, setCategoryImage] = useState<File | null>(null);
  const [bannerImage, setBannerImage] = useState<File | null>(null);

  const [categoryImagePreview, setCategoryImagePreview] = useState("");
  const [bannerImagePreview, setBannerImagePreview] = useState("");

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
    async function fetchCategories() {
      try {
        const response = await fetch("/api/admin/categories");
        const data = await response.json();

        if (response.ok) {
          setCategories(data.categories || []);
        }
      } catch (error) {
        console.error("Failed to fetch categories:", error);
      }
    }

    fetchCategories();
  }, []);

  // Cleanup image previews when the component unmounts
  useEffect(() => {
    return () => {
      if (categoryImagePreview) {
        URL.revokeObjectURL(categoryImagePreview);
      }

      if (bannerImagePreview) {
        URL.revokeObjectURL(bannerImagePreview);
      }
    };
  }, [categoryImagePreview, bannerImagePreview]);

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

  function handleCategoryImageChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    setCategoryImage(file);
    setCategoryImagePreview(URL.createObjectURL(file));
    setFormData((prev) => ({
      ...prev,
      image: "",
    }));
  }

  function handleBannerImageChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    setBannerImage(file);
    setBannerImagePreview(URL.createObjectURL(file));
    setFormData((prev) => ({
      ...prev,
      bannerImage: "",
    }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const payload = new FormData();

      payload.append("name", formData.name);
      payload.append("slug", formData.slug);
      payload.append("description", formData.description);
      payload.append("image", formData.image);
      payload.append("bannerImage", formData.bannerImage);
      payload.append("parentId", formData.parentId);
      payload.append("isActive", String(formData.isActive));
      payload.append("sortOrder", String(formData.sortOrder));

      if (categoryImage) {
        payload.append("imageFile", categoryImage);
      }

      if (bannerImage) {
        payload.append("bannerImageFile", bannerImage);
      }

      const response = await fetch("/api/admin/categories", {
        method: "POST",
        body: payload,
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to create category.");
        return;
      }

      window.alert("Category created successfully!");

      router.push("/admin/categories");
      router.refresh();
    } catch (error) {
      console.error("Create category error:", error);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Add Category
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create a new jewellery product category.
          </p>
        </div>

        <Link
          href="/admin/categories"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Back to Categories
        </Link>
      </div>

      {/* Error Message */}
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

        {/* Category Images */}
        <section className="space-y-5">
          <h2 className="text-lg font-semibold text-gray-900">
            Category Images
          </h2>

          {/* Category Image */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Category Image
            </label>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleCategoryImageChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-gray-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-200"
            />

            <p className="text-xs text-gray-500">
              JPG, PNG, or WebP. Maximum size: 30 MB.
            </p>

            {categoryImagePreview && (
              <div className="relative mt-3 w-fit">
                <Image
                  src={categoryImagePreview}
                  alt="Category image preview"
                  width={192}
                  height={192}
                  unoptimized
                  className="h-48 w-48 rounded-lg border border-gray-200 object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    setCategoryImage(null);
                    setCategoryImagePreview("");
                  }}
                  className="mt-2 rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                >
                  Remove Image
                </button>
              </div>
            )}
          </div>

          {/* Banner Image */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Category Banner Image
            </label>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleBannerImageChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-gray-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-200"
            />

            <p className="text-xs text-gray-500">
              JPG, PNG, or WebP. Maximum size: 30 MB.
              Use image 01 for the category banner.
            </p>

            {bannerImagePreview && (
              <div className="relative mt-3">
               <Image
                  src={bannerImagePreview}
                  alt="Category banner preview"
                  width={1200}
                  height={400}
                  unoptimized
                  className="h-48 w-full rounded-lg border border-gray-200 object-cover"
                />

                <button
                  type="button"
                  onClick={() => {
                    setBannerImage(null);
                    setBannerImagePreview("");
                  }}
                  className="mt-2 rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                >
                  Remove Banner
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Category Settings */}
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
            disabled={loading}
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Category"}
          </button>
        </div>
      </form>
    </div>
  );
}