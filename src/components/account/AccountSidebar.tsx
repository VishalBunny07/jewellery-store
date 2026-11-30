
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const accountLinks = [
  { label: "Account Overview", href: "/account" },
  { label: "My Profile", href: "/account/profile" },
  { label: "My Orders", href: "/account/orders" },
  { label: "My Addresses", href: "/account/addresses" },
  { label: "Change Password", href: "/account/change-password" },
];

export default function AccountSidebar({
  user,
}: {
  user: { name: string; email: string };
}) {
  const pathname = usePathname();

  return (
    <aside className="h-fit border border-border bg-white">
      <div className="border-b border-border p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F5EFE5] font-serif text-xl text-primary">
          {user.name.charAt(0).toUpperCase()}
        </div>

        <h2 className="mt-4 font-serif text-lg text-primary">
          {user.name}
        </h2>

        <p className="mt-1 break-all text-xs text-muted">
          {user.email}
        </p>
      </div>

      <nav className="p-3">
        <p className="px-3 pb-3 pt-2 text-[10px] tracking-[0.2em] text-muted">
          YOUR ACCOUNT
        </p>

        {accountLinks.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/account" &&
              pathname.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`mb-1 block px-3 py-3 text-sm transition-colors ${
                isActive
                  ? "bg-[#F8F4ED] font-medium text-primary"
                  : "text-foreground hover:bg-[#FAF8F4] hover:text-primary"
              }`}
            >
              {item.label}
            </Link>
          );
        })}

        <div className="my-3 border-t border-border" />

        <Link
          href="/wishlist"
          className="block px-3 py-3 text-sm text-foreground transition-colors hover:bg-[#FAF8F4] hover:text-primary"
        >
          My Wishlist
        </Link>

        <Link
          href="/cart"
          className="block px-3 py-3 text-sm text-foreground transition-colors hover:bg-[#FAF8F4] hover:text-primary"
        >
          Shopping Bag
        </Link>
      </nav>
    </aside>
  );
}
