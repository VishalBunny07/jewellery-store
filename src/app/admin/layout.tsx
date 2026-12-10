
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/admin";
import AdminSidebar from "@/components/admin/AdminSidebar";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Admin Panel | Sanketbhai Jewellery",
    template: "%s | Admin Panel",
  },
  robots: {
    index: false,
    follow: false,
    noarchive: true,
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAdmin();

  return (
    <div className="flex min-h-screen bg-[#F8F6F2] text-[#29221E]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
