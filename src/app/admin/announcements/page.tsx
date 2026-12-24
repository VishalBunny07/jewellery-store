
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/admin";
import AnnouncementsManager from "@/components/admin/AnnouncementsManager";

export const metadata: Metadata = {
  title: "Announcements",
  description: "Manage storefront announcements.",
};

// export const dynamic = "force-dynamic";
export const instant = false;

export default async function AnnouncementsPage() {
  await requireAdmin();

  return (
    <div className="min-h-screen bg-[#F8F6F2] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#927B68]">
            Management
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#30201F] sm:text-3xl">
            Announcements
          </h1>

          <p className="mt-2 text-sm text-[#927B68]">
            Manage messages displayed on your jewellery storefront.
          </p>
        </div>

        <AnnouncementsManager />
      </div>
    </div>
  );
}
