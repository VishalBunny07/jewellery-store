
"use client";

import { useCallback, useEffect, useState } from "react";

type BannerPlacement =
  | "HOMEPAGE"
  | "RINGS"
  | "EARRINGS"
  | "NECKLACES"
  | "BRACELETS"
  | "MANGALSUTRA"
  | "GIFTING"
  | "COLLECTIONS"
  | "CUSTOM";

type WebBanner = {
  id: number;
  title: string;
  subtitle: string | null;
  placement: BannerPlacement;
  desktopImage: string;
  mobileImage: string | null;
  buttonText: string | null;
  buttonUrl: string | null;
  priority: number;
  isPublished: boolean;
  isHidden: boolean;
  showTitle: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
};

type BannerForm = {
  title: string;
  subtitle: string;
  placement: BannerPlacement;
  desktopImage: string;
  mobileImage: string;
  buttonText: string;
  buttonUrl: string;
  priority: string;
  isPublished: boolean;
  isHidden: boolean;
  showTitle: boolean;
  startsAt: string;
  endsAt: string;
};

const placements: BannerPlacement[] = [
  "HOMEPAGE",
  "RINGS",
  "EARRINGS",
  "NECKLACES",
  "BRACELETS",
  "MANGALSUTRA",
  "GIFTING",
  "COLLECTIONS",
  "CUSTOM",
];

const initialForm: BannerForm = {
  title: "",
  subtitle: "",
  placement: "HOMEPAGE",
  desktopImage: "",
  mobileImage: "",
  buttonText: "",
  buttonUrl: "",
  priority: "1",
  isPublished: false,
  isHidden: false,
  showTitle: false,
  startsAt: "",
  endsAt: "",
};

function toDateTimeLocal(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60_000);

  return localDate.toISOString().slice(0, 16);
}

function toISOStringOrNull(value: string) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function WebBannerManager() {
  const [banners, setBanners] = useState<WebBanner[]>([]);
  const [form, setForm] = useState<BannerForm>(initialForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [desktopUploading, setDesktopUploading] = useState(false);
  const [mobileUploading, setMobileUploading] = useState(false);
  const [selectedDesktopFile, setSelectedDesktopFile] = useState<File | null>(null);
  const [selectedMobileFile, setSelectedMobileFile] = useState<File | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/admin/web-banners", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load banners");
      }

      setBanners(data.banners ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadBanners() {
      try {
        const response = await fetch("/api/admin/web-banners", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load banners");
        }

        if (!cancelled) {
          setBanners(data.banners ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadBanners();

    return () => {
      cancelled = true;
    };
  }, []);

  function updateForm<K extends keyof BannerForm>(
    key: K,
    value: BannerForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
    setSelectedDesktopFile(null);
    setSelectedMobileFile(null);
    setError("");
    setSuccess("");
  }

  async function uploadImage(
    file: File,
    field: "desktopImage" | "mobileImage"
  ) {
    setError("");
    setSuccess("");

    if (field === "desktopImage") {
      setDesktopUploading(true);
    } else {
      setMobileUploading(true);
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("placement", form.placement);

      const response = await fetch(
        "/api/admin/web-banners/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image upload failed");
      }

      updateForm(field, data.imageUrl);

      setSuccess(
        field === "desktopImage"
          ? "Desktop image uploaded successfully."
          : "Mobile image uploaded successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Image upload failed"
      );
    } finally {
      if (field === "desktopImage") {
        setDesktopUploading(false);
      } else {
        setMobileUploading(false);
      }
    }
  }

  function handleEdit(banner: WebBanner) {
    setEditingId(banner.id);

    setForm({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      placement: banner.placement,
      desktopImage: banner.desktopImage,
      mobileImage: banner.mobileImage ?? "",
      buttonText: banner.buttonText ?? "",
      buttonUrl: banner.buttonUrl ?? "",
      priority: String(banner.priority),
      isPublished: banner.isPublished,
      isHidden: banner.isHidden,
      showTitle: banner.showTitle ?? false,
      startsAt: toDateTimeLocal(banner.startsAt),
      endsAt: toDateTimeLocal(banner.endsAt),
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Banner title is required.");
      return;
    }

    if (!form.desktopImage.trim()) {
      setError("Desktop image is required.");
      return;
    }

    const priority = Number(form.priority);

    if (!Number.isInteger(priority) || priority < 1) {
      setError("Priority must be a positive integer.");
      return;
    }

    const startsAt = toISOStringOrNull(form.startsAt);
    const endsAt = toISOStringOrNull(form.endsAt);

    if (form.startsAt && !startsAt) {
      setError("Please enter a valid start date.");
      return;
    }

    if (form.endsAt && !endsAt) {
      setError("Please enter a valid end date.");
      return;
    }

    if (
      startsAt &&
      endsAt &&
      new Date(endsAt).getTime() <= new Date(startsAt).getTime()
    ) {
      setError("End date must be after start date.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      placement: form.placement,
      desktopImage: form.desktopImage.trim(),
      mobileImage: form.mobileImage.trim() || null,
      buttonText: form.buttonText.trim() || null,
      buttonUrl: form.buttonUrl.trim() || null,
      priority,
      isPublished: form.isPublished,
      isHidden: form.isHidden,
      showTitle: form.showTitle,
      startsAt,
      endsAt,
    };

    try {
      setSaving(true);

      const response = await fetch(
        editingId
          ? `/api/admin/web-banners/${editingId}`
          : "/api/admin/web-banners",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save banner");
      }

      setSuccess(
        editingId
          ? "Banner updated successfully."
          : "Banner created successfully."
      );

      resetForm();
      await fetchBanners();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateBanner(
    banner: WebBanner,
    updates: Partial<WebBanner>
  ) {
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/web-banners/${banner.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updates),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update banner");
      }

      setSuccess("Banner updated successfully.");
      await fetchBanners();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    }
  }

  async function handleDelete(banner: WebBanner) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${banner.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/web-banners/${banner.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete banner");
      }

      setSuccess("Banner deleted successfully.");
      await fetchBanners();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    }
  }

  const isUploading = desktopUploading || mobileUploading;

  return (
    <div className="space-y-8 px-5 py-6 lg:px-8">
      {/* Banner Form */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            {editingId ? "Edit Banner" : "Create New Banner"}
          </h2>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Title */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Banner Title *
              </label>

              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  updateForm("title", e.target.value)
                }
                required
                placeholder="Example: Festive Collection"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />
            </div>

            {/* Placement */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Placement *
              </label>

              <select
                value={form.placement}
                onChange={(e) =>
                  updateForm(
                    "placement",
                    e.target.value as BannerPlacement
                  )
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              >
                {placements.map((placement) => (
                  <option key={placement} value={placement}>
                    {placement}
                  </option>
                ))}
              </select>
            </div>

            {/* Subtitle */}
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Subtitle
              </label>

              <textarea
                value={form.subtitle}
                onChange={(e) =>
                  updateForm("subtitle", e.target.value)
                }
                rows={2}
                placeholder="Optional banner subtitle"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />
            </div>

            {/* Desktop Image Upload */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#30201F]">
                Desktop Banner Image *
              </label>

              <div className="rounded-xl border border-dashed border-[#D6B58B] bg-[#FAF7F2] p-4">
                <div className="mb-3">
                  <p className="text-sm font-medium text-[#30201F]">Desktop Banner</p>
                  <p className="text-xs text-gray-500">
                    Recommended: 1920 × 600 px · JPG, PNG, WEBP · Max 30 MB
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="desktop-banner-file"
                    className="cursor-pointer rounded-lg border border-[#D6B58B] bg-white px-4 py-2 text-sm font-medium text-[#30201F] transition hover:bg-[#F3E7D5]"
                  >
                    Choose File
                  </label>

                  <input
                    id="desktop-banner-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setSelectedDesktopFile(file);
                      if (file) {
                        void uploadImage(file, "desktopImage");
                      }
                      e.target.value = "";
                    }}
                    disabled={desktopUploading}
                  />

                  <span className="max-w-full truncate text-sm text-gray-600">
                    {desktopUploading
                      ? "Uploading image..."
                      : selectedDesktopFile?.name ||
                        (form.desktopImage ? "Image uploaded" : "No file chosen")}
                  </span>
                </div>

                {form.desktopImage && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium text-gray-600">Desktop Image Preview</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.desktopImage}
                      alt="Desktop banner preview"
                      className="h-36 w-full rounded-lg border border-gray-200 object-cover"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Mobile Image Upload */}
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#30201F]">
                Mobile Banner Image
              </label>

              <div className="rounded-xl border border-dashed border-[#D6B58B] bg-[#FAF7F2] p-4">
                <div className="mb-3">
                  <p className="text-sm font-medium text-[#30201F]">Mobile Banner</p>
                  <p className="text-xs text-gray-500">
                    Recommended: 750 × 1000 px · JPG, PNG, WEBP · Max 30 MB
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="mobile-banner-file"
                    className="cursor-pointer rounded-lg border border-[#D6B58B] bg-white px-4 py-2 text-sm font-medium text-[#30201F] transition hover:bg-[#F3E7D5]"
                  >
                    Choose File
                  </label>

                  <input
                    id="mobile-banner-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setSelectedMobileFile(file);
                      if (file) {
                        void uploadImage(file, "mobileImage");
                      }
                      e.target.value = "";
                    }}
                    disabled={mobileUploading}
                  />

                  <span className="max-w-full truncate text-sm text-gray-600">
                    {mobileUploading
                      ? "Uploading image..."
                      : selectedMobileFile?.name ||
                        (form.mobileImage ? "Image uploaded" : "No file chosen")}
                  </span>
                </div>

                {form.mobileImage && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium text-gray-600">Mobile Image Preview</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.mobileImage}
                      alt="Mobile banner preview"
                      className="h-48 w-36 rounded-lg border border-gray-200 object-cover"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Button Text */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Button Text
              </label>

              <input
                type="text"
                value={form.buttonText}
                onChange={(e) =>
                  updateForm("buttonText", e.target.value)
                }
                placeholder="Shop Now"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />
            </div>

            {/* Button URL */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Button URL
              </label>

              <input
                type="text"
                value={form.buttonUrl}
                onChange={(e) =>
                  updateForm("buttonUrl", e.target.value)
                }
                placeholder="/collections/festive"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Priority *
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={form.priority}
                onChange={(e) =>
                  updateForm("priority", e.target.value)
                }
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />

              <p className="mt-1 text-xs text-gray-500">
                Lower number means higher priority. Priority 1 appears first.
              </p>
            </div>

            {/* Start Date */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Start Date & Time
              </label>

              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) =>
                  updateForm("startsAt", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                End Date & Time
              </label>

              <input
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) =>
                  updateForm("endsAt", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
              />
            </div>
          </div>

          {/* Publish / Hide / Show Title */}
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) =>
                  updateForm("isPublished", e.target.checked)
                }
                className="h-4 w-4 rounded"
              />
              Published
            </label>

            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.isHidden}
                onChange={(e) =>
                  updateForm("isHidden", e.target.checked)
                }
                className="h-4 w-4 rounded"
              />
              Hidden
            </label>

            <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
              <input
                type="checkbox"
                checked={form.showTitle}
                onChange={(e) =>
                  updateForm("showTitle", e.target.checked)
                }
                className="h-4 w-4 rounded"
              />
              Show Banner Title on Website
            </label>
          </div>

          <p className="text-xs text-gray-500">
            Enable this option to display the Banner Title over the category banner.
            Keep it disabled if the banner artwork already contains text.
          </p>

          {/* Submit */}
          <button
            type="submit"
            disabled={saving || isUploading}
            className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : isUploading
                ? "Uploading Image..."
                : editingId
                  ? "Update Banner"
                  : "Create Banner"}
          </button>
        </form>
      </section>

      {/* Banner List */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Existing Banners
          </h2>

          <button
            type="button"
            onClick={fetchBanners}
            disabled={loading}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading banners...
          </p>
        ) : banners.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No banners created yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-900px text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <th className="px-3 py-3">Banner</th>
                  <th className="px-3 py-3">Placement</th>
                  <th className="px-3 py-3">Priority</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Schedule</th>
                  <th className="px-3 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {banners.map((banner) => (
                  <tr
                    key={banner.id}
                    className="border-b border-gray-100 last:border-0"
                  >
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-20 overflow-hidden rounded-md bg-gray-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={banner.desktopImage}
                            alt={banner.title}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div>
                          <p className="font-medium text-gray-900">
                            {banner.title}
                          </p>

                          <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                            {banner.desktopImage}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-4">
                      <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium">
                        {banner.placement}
                      </span>
                    </td>

                    <td className="px-3 py-4 font-medium">
                      {banner.priority}
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex flex-col gap-1">
                        <span
                          className={
                            banner.isPublished
                              ? "text-xs font-medium text-green-700"
                              : "text-xs font-medium text-gray-500"
                          }
                        >
                          {banner.isPublished ? "Published" : "Draft"}
                        </span>

                        <span
                          className={
                            banner.isHidden
                              ? "text-xs font-medium text-red-600"
                              : "text-xs text-gray-500"
                          }
                        >
                          {banner.isHidden ? "Hidden" : "Visible"}
                        </span>
                      </div>
                    </td>

                    <td className="px-3 py-4 text-xs text-gray-600">
                      <div>
                        Start:{" "}
                        {banner.startsAt
                          ? new Date(
                              banner.startsAt
                            ).toLocaleString()
                          : "Immediately"}
                      </div>

                      <div className="mt-1">
                        End:{" "}
                        {banner.endsAt
                          ? new Date(
                              banner.endsAt
                            ).toLocaleString()
                          : "No end date"}
                      </div>
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(banner)}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateBanner(banner, {
                              isPublished: !banner.isPublished,
                            })
                          }
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
                        >
                          {banner.isPublished
                            ? "Unpublish"
                            : "Publish"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateBanner(banner, {
                              isHidden: !banner.isHidden,
                            })
                          }
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium hover:bg-gray-50"
                        >
                          {banner.isHidden ? "Show" : "Hide"}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(banner)}
                          className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
