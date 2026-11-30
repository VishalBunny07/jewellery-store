
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import ProfileForm from "@/components/account/ProfileForm";

function ProfileLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-36 bg-border" />
      <div className="h-96 bg-border" />
    </div>
  );
}

async function ProfileContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const result = await db.query(
    `SELECT "name", "email", "phone", "emailVerified", "phoneVerified"
     FROM "User"
     WHERE "id" = $1
     LIMIT 1`,
    [user.id]
  );

  const profile = result.rows[0];

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <section className="border border-border bg-white p-6 md:p-8">
        <p className="text-[10px] tracking-[0.2em] text-muted">
          PERSONAL INFORMATION
        </p>

        <h2 className="mt-3 font-serif text-2xl text-primary md:text-3xl">
          My Profile
        </h2>

        <p className="mt-2 text-sm leading-6 text-muted">
          Manage your personal information and keep your account details up to date.
        </p>
      </section>

      <ProfileForm
        initialProfile={{
          name: profile.name,
          email: profile.email,
          phone: profile.phone ?? "",
          emailVerified: profile.emailVerified,
          phoneVerified: profile.phoneVerified,
        }}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProfileContent />
    </Suspense>
  );
}
