import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import CheckoutForm from "@/components/checkout/CheckoutForm";

export const instant = false;

export default async function CheckoutPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent("/checkout")}`);
  }

  if (user.role !== "CUSTOMER") {
    redirect("/");
  }

  return (
    <main className="container mx-auto px-4 py-10">
      <h1 className="text-3xl font-semibold">Checkout</h1>

      <p className="mt-2 text-gray-600">
        Complete your delivery details and place your order.
      </p>

      <CheckoutForm />
    </main>
  );
}