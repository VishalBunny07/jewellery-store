
import "server-only";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=%2Fadmin%2Fdashboard");
  }

  if (user.role !== "ADMIN") {
    redirect("/");
  }

  return user;
}
