
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { Suspense } from "react";

interface DashboardStats {
  totalOrders: string;
  totalAddresses: string;
}

interface RecentOrder {
  id: number;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: string;
  createdAt: Date;
}

async function AccountContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const [statsResult, ordersResult] = await Promise.all([
    db.query<DashboardStats>(
      `SELECT
        (SELECT COUNT(*) FROM "Order" WHERE "userId" = $1)::text AS "totalOrders",
        (SELECT COUNT(*) FROM "Address" WHERE "userId" = $1)::text AS "totalAddresses"`,
      [user.id]
    ),

    db.query<RecentOrder>(
      `SELECT
        id,
        "orderNumber",
        status,
        "paymentStatus",
        "totalAmount"::text AS "totalAmount",
        "createdAt"
       FROM "Order"
       WHERE "userId" = $1
       ORDER BY "createdAt" DESC
       LIMIT 5`,
      [user.id]
    ),
  ]);

  const stats = statsResult.rows[0];
  const recentOrders = ordersResult.rows;

  const cards = [
    {
      label: "TOTAL ORDERS",
      value: stats.totalOrders,
      description: "Your jewellery purchases",
    },
    {
      label: "SAVED ADDRESSES",
      value: stats.totalAddresses,
      description: "Your delivery locations",
    },
    {
      label: "WISHLIST",
      value: "—",
      description: "Your saved favourites",
      href: "/wishlist",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="border border-border bg-white p-6 md:p-8">
        <p className="text-[10px] tracking-[0.2em] text-muted">
          ACCOUNT OVERVIEW
        </p>

        <h2 className="mt-3 font-serif text-2xl text-primary md:text-3xl">
          Welcome back, {user.name}
        </h2>

        <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
          Discover your account activity, manage your personal
          information and keep track of your jewellery purchases.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account/profile"
            className="bg-primary px-6 py-3 text-xs tracking-wider text-white transition-opacity hover:opacity-90"
          >
            VIEW MY PROFILE
          </Link>

          <Link
            href="/account/orders"
            className="border border-border px-6 py-3 text-xs tracking-wider text-primary transition-colors hover:bg-[#F8F4ED]"
          >
            VIEW MY ORDERS
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="border border-border bg-white p-5"
          >
            <p className="text-[10px] tracking-[0.15em] text-muted">
              {card.label}
            </p>

            <p className="mt-3 font-serif text-3xl text-primary">
              {card.value}
            </p>

            <p className="mt-2 text-xs text-muted">
              {card.description}
            </p>

            {card.href && (
              <Link
                href={card.href}
                className="mt-4 inline-block text-xs text-primary underline underline-offset-4"
              >
                Explore
              </Link>
            )}
          </div>
        ))}
      </section>

      <section className="border border-border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 md:p-6">
          <div>
            <h2 className="font-serif text-xl text-primary">
              Recent Orders
            </h2>
            <p className="mt-1 text-xs text-muted">
              Your latest jewellery purchases
            </p>
          </div>

          <Link
            href="/account/orders"
            className="text-xs text-primary underline underline-offset-4"
          >
            View all orders
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="px-5 py-12 text-center md:py-16">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F8F4ED] font-serif text-2xl text-primary">
              ♡
            </div>

            <h3 className="mt-5 font-serif text-xl text-primary">
              Your journey begins here
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
              You haven`t placed any orders yet. Explore our
              collections and discover something beautiful.
            </p>

            <Link
              href="/"
              className="mt-6 inline-block bg-primary px-7 py-3 text-xs tracking-wider text-white transition-opacity hover:opacity-90"
            >
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {order.orderNumber}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {new Date(order.createdAt).toLocaleDateString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </p>
                </div>

                <div className="text-sm text-foreground">
                  ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                </div>

                <div className="text-xs text-muted">
                  {order.status}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
function AccountLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-52 bg-border" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-32 bg-border" />
        <div className="h-32 bg-border" />
        <div className="h-32 bg-border" />
      </div>
      <div className="h-64 bg-border" />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountLoading />}>
      <AccountContent />
    </Suspense>
  );
}