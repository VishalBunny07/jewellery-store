
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Megaphone,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Send,
  Clock,
  Loader2,
  X,
} from "lucide-react";

type Announcement = {
  id: number;
  message: string;
  displayMode: "STATIC" | "ANIMATED";
  isPublished: boolean;
  isHidden: boolean;
  sortOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type AnnouncementForm = {
  message: string;
  displayMode: "STATIC" | "ANIMATED";
  sortOrder: number;
  startsAt: string;
  endsAt: string;
};

const emptyForm: AnnouncementForm = {
  message: "",
  displayMode: "STATIC",
  sortOrder: 0,
  startsAt: "",
  endsAt: "",
};

function toDateInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

export default function AnnouncementsManager() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AnnouncementForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchAnnouncements = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/announcements", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load announcements.");
      }

      setAnnouncements(data.announcements ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load announcements."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
        void Promise.resolve().then(() => {
            fetchAnnouncements();
        });
    }, [fetchAnnouncements]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(announcement: Announcement) {
    setEditingId(announcement.id);
    setForm({
      message: announcement.message,
      displayMode: announcement.displayMode,
      sortOrder: announcement.sortOrder,
      startsAt: toDateInput(announcement.startsAt),
      endsAt: toDateInput(announcement.endsAt),
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        message: form.message.trim(),
        displayMode: form.displayMode,
        sortOrder: Number(form.sortOrder),
        startsAt: form.startsAt
          ? new Date(form.startsAt).toISOString()
          : null,
        endsAt: form.endsAt
          ? new Date(form.endsAt).toISOString()
          : null,
      };

      const response = await fetch(
        editingId
          ? `/api/admin/announcements/${editingId}`
          : "/api/admin/announcements",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save announcement.");
      }

      setSuccess(data.message || "Announcement saved successfully.");
      closeForm();
      await fetchAnnouncements();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save announcement."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAnnouncement(
    id: number,
    updates: Partial<Announcement>
  ) {
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/announcements/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update announcement.");
      }

      setSuccess(data.message || "Announcement updated successfully.");
      await fetchAnnouncements();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update announcement."
      );
    }
  }

  async function deleteAnnouncement(announcement: Announcement) {
    const confirmed = window.confirm(
      `Permanently delete this announcement?\n\n"${announcement.message}"`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/announcements/${announcement.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete announcement.");
      }

      setSuccess(data.message || "Announcement deleted successfully.");
      await fetchAnnouncements();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete announcement."
      );
    }
  }

  const publishedCount = announcements.filter(
    (item) => item.isPublished && !item.isHidden
  ).length;

  const hiddenCount = announcements.filter((item) => item.isHidden).length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E9E1D8] bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-[#927B68]">Total Announcements</p>
              <p className="mt-2 text-2xl font-semibold text-[#30201F]">
                {announcements.length}
              </p>
            </div>
            <Megaphone className="text-[#927B68]" size={24} />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E9E1D8] bg-white p-5">
          <p className="text-sm text-[#927B68]">Visible / Published</p>
          <p className="mt-2 text-2xl font-semibold text-[#30201F]">
            {publishedCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E9E1D8] bg-white p-5">
          <p className="text-sm text-[#927B68]">Hidden</p>
          <p className="mt-2 text-2xl font-semibold text-[#30201F]">
            {hiddenCount}
          </p>
        </div>
      </div>

      {/* Main Panel */}
      <div className="overflow-hidden rounded-2xl border border-[#E9E1D8] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E9E1D8] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-[#30201F]">
              Storefront Announcements
            </h2>
            <p className="mt-1 text-sm text-[#927B68]">
              Create and control messages displayed on your website.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#30201F] px-4 py-3 text-sm font-medium text-white transition hover:bg-[#4A302D]"
          >
            <Plus size={17} />
            Add Announcement
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="mx-5 mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mx-5 mt-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-[#927B68]">
            <Loader2 className="animate-spin" size={20} />
            Loading announcements...
          </div>
        ) : announcements.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 rounded-full bg-[#FAF8F5] p-4">
              <Megaphone size={28} className="text-[#927B68]" />
            </div>
            <h3 className="font-semibold text-[#30201F]">
              No announcements yet
            </h3>
            <p className="mt-2 max-w-sm text-sm text-[#927B68]">
              Create your first announcement to display a message on your
              jewellery storefront.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#30201F] px-4 py-3 text-sm font-medium text-white hover:bg-[#4A302D]"
            >
              <Plus size={17} />
              Create Announcement
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E9E1D8]">
            {announcements.map((announcement) => (
              <div
                key={announcement.id}
                className="flex flex-col gap-4 p-5 transition hover:bg-[#FAF8F5] lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F3E8D8] px-3 py-1 text-xs font-semibold text-[#7C5B38]">
                      {announcement.displayMode}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        announcement.isPublished
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {announcement.isPublished ? "Published" : "Unpublished"}
                    </span>

                    {announcement.isHidden && (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                        Hidden
                      </span>
                    )}

                    <span className="rounded-full bg-[#FAF8F5] px-3 py-1 text-xs text-[#927B68]">
                      Order: {announcement.sortOrder}
                    </span>
                  </div>

                  <p className="wrap-break-word text-sm font-medium leading-6 text-[#30201F]">
                    {announcement.message}
                  </p>

                  {(announcement.startsAt || announcement.endsAt) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#927B68]">
                      <Clock size={13} />
                      {announcement.startsAt && (
                        <span>
                          Starts:{" "}
                          {new Date(announcement.startsAt).toLocaleString()}
                        </span>
                      )}
                      {announcement.endsAt && (
                        <span>
                          Ends: {new Date(announcement.endsAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      updateAnnouncement(announcement.id, {
                        isPublished: !announcement.isPublished,
                      })
                    }
                    title={
                      announcement.isPublished ? "Unpublish" : "Publish"
                    }
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      announcement.isPublished
                        ? "border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                        : "border-[#E9E1D8] bg-white text-[#30201F] hover:bg-[#FAF8F5]"
                    }`}
                  >
                    <Send size={14} />
                    {announcement.isPublished ? "Unpublish" : "Publish"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateAnnouncement(announcement.id, {
                        isHidden: !announcement.isHidden,
                      })
                    }
                    title={announcement.isHidden ? "Show" : "Hide"}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E9E1D8] bg-white px-3 py-2 text-xs font-medium text-[#30201F] transition hover:bg-[#FAF8F5]"
                  >
                    {announcement.isHidden ? (
                      <Eye size={14} />
                    ) : (
                      <EyeOff size={14} />
                    )}
                    {announcement.isHidden ? "Show" : "Hide"}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(announcement)}
                    title="Edit"
                    className="rounded-lg border border-[#E9E1D8] bg-white p-2.5 text-[#927B68] transition hover:bg-[#FAF8F5] hover:text-[#30201F]"
                  >
                    <Pencil size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteAnnouncement(announcement)}
                    title="Delete permanently"
                    className="rounded-lg border border-red-100 bg-white p-2.5 text-red-500 transition hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E9E1D8] px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-semibold text-[#30201F]">
                  {editingId ? "Edit Announcement" : "Create Announcement"}
                </h2>
                <p className="mt-1 text-xs text-[#927B68]">
                  Configure your storefront message.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-[#927B68] hover:bg-[#FAF8F5] hover:text-[#30201F]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
              <div>
                <label
                  htmlFor="announcement-message"
                  className="mb-2 block text-sm font-medium text-[#30201F]"
                >
                  Announcement Message
                </label>

                <textarea
                  id="announcement-message"
                  value={form.message}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      message: event.target.value,
                    }))
                  }
                  required
                  maxLength={1000}
                  rows={4}
                  placeholder="Example: Discover timeless elegance with our latest jewellery collection."
                  className="w-full resize-y rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-3 text-sm text-[#30201F] outline-none transition placeholder:text-[#B3A292] focus:border-[#927B68] focus:ring-2 focus:ring-[#927B68]/10"
                />

                <p className="mt-1 text-right text-xs text-[#927B68]">
                  {form.message.length}/1000
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="announcement-display-mode"
                    className="mb-2 block text-sm font-medium text-[#30201F]"
                  >
                    Display Mode
                  </label>

                  <select
                    id="announcement-display-mode"
                    value={form.displayMode}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        displayMode: event.target.value as
                          | "STATIC"
                          | "ANIMATED",
                      }))
                    }
                    className="w-full rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
                  >
                    <option value="STATIC">Static — No animation</option>
                    <option value="ANIMATED">Animated — RTL scrolling</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="announcement-sort-order"
                    className="mb-2 block text-sm font-medium text-[#30201F]"
                  >
                    Sort Order
                  </label>

                  <input
                    id="announcement-sort-order"
                    type="number"
                    step="1"
                    value={form.sortOrder}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        sortOrder: Number(event.target.value),
                      }))
                    }
                    required
                    className="w-full rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
                  />
                </div>
              </div>

              <div>
                <p className="mb-3 text-sm font-medium text-[#30201F]">
                  Schedule (Optional)
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="announcement-starts-at"
                      className="mb-2 block text-xs text-[#927B68]"
                    >
                      Start Date & Time
                    </label>

                    <input
                      id="announcement-starts-at"
                      type="datetime-local"
                      value={form.startsAt}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          startsAt: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-3 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="announcement-ends-at"
                      className="mb-2 block text-xs text-[#927B68]"
                    >
                      End Date & Time
                    </label>

                    <input
                      id="announcement-ends-at"
                      type="datetime-local"
                      value={form.endsAt}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          endsAt: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-3 py-3 text-sm text-[#30201F] outline-none focus:border-[#927B68]"
                    />
                  </div>
                </div>

                <p className="mt-2 text-xs leading-5 text-[#927B68]">
                  Leave dates empty to display the announcement without a time
                  restriction. End time must be later than start time.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-[#E9E1D8] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-[#E9E1D8] px-5 py-3 text-sm font-medium text-[#30201F] transition hover:bg-[#FAF8F5] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !form.message.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#30201F] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#4A302D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && <Loader2 className="animate-spin" size={16} />}
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Announcement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
