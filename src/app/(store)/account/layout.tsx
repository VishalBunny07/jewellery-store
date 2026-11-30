
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import AccountSidebar from "@/components/account/AccountSidebar";

function AccountLoading() {
  return (
    <section className="min-h-400px animate-pulse">
      <div className="h-8 w-48 bg-border" />
      <div className="mt-6 grid gap-6 md:grid-cols-[250px_1fr]">
        <div className="h-64 bg-border" />
        <div className="h-80 bg-border" />
      </div>
    </section>
  );
}

async function AccountLayoutContent({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <section className="min-h-screen bg-background">
      <div className="section-container py-10 md:py-14">
        <div className="mb-8">
          <p className="text-[10px] tracking-[0.25em] text-muted">
            SANKETBHAI JEWELLERY
          </p>

          <h1 className="mt-2 font-serif text-3xl text-primary md:text-4xl">
            My Account
          </h1>

          <p className="mt-2 text-sm text-muted">
            Your personal space to manage your account and purchases.
          </p>
        </div>

        <div className="grid items-start gap-6 md:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
          <AccountSidebar
            user={{
              name: user.name,
              email: user.email,
            }}
          />

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<AccountLoading />}>
      <AccountLayoutContent>{children}</AccountLayoutContent>
    </Suspense>
  );
}
