"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Tags,
  Warehouse,
  Users,
  Truck,
  Settings,
  Store,
  Megaphone,
  Image,
  LogOut,
  Loader2,
} from "lucide-react";

const navigation = [
  {
    label: "OVERVIEW",
    items: [
      { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
      { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
    ],
  },
  {
    label: "CATALOGUE",
    items: [
      { name: "Products", href: "/admin/products", icon: Package },
      { name: "Categories", href: "/admin/categories", icon: Tags },
      { name: "Inventory", href: "/admin/inventory", icon: Warehouse },
    ],
  },
  {
    label: "MANAGEMENT",
    items: [
      { name: "Customers", href: "/admin/customers", icon: Users },
      { name: "Suppliers", href: "/admin/suppliers", icon: Truck },
      { name: "Announcements", href: "/admin/announcements", icon: Megaphone },
      { name: "Web Banners", href: "/admin/web-banners", icon: Image },
      { name: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;

    const confirmed = window.confirm("Are you sure you want to log out?");

    if (!confirmed) return;

    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Admin logout error:", error);

      window.alert("Unable to log out. Please try again.");

      setIsLoggingOut(false);
    }
  }

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col self-start bg-[#30201F] text-white">
      {/* Sidebar Header */}
      <div className="border-b border-white/10 px-6 py-6">
        <Link href="/admin/dashboard" className="block">
          <span className="font-serif text-xl tracking-wide">
            SANKETBHAI
          </span>

          <span className="mt-1 block text-[10px] tracking-[0.25em] text-[#D6B58B]">
            JEWELLERY
          </span>
        </Link>

        <div className="mt-5 inline-flex rounded-full border border-[#D6B58B]/40 px-3 py-1 text-[10px] tracking-widest text-[#D6B58B]">
          ADMIN PANEL
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-3 px-3 text-[10px] font-medium tracking-[0.2em] text-white/40">
              {group.label}
            </p>

            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/admin/dashboard" &&
                    pathname.startsWith(`${item.href}/`));

                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${
                      active
                        ? "bg-[#D6B58B] text-[#30201F]"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.7} />

                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="space-y-1 border-t border-white/10 p-4">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Store size={18} strokeWidth={1.7} />

          <span>View Store</span>
        </Link>

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-white/70 transition-colors hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoggingOut ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <LogOut size={18} strokeWidth={1.7} />
          )}

          <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
        </button>
      </div>
    </aside>
  );
}