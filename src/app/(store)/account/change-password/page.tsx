
import ChangePasswordForm from "@/components/account/ChangePasswordForm";

export const metadata = {
  title: "Change Password | My Account",
  description: "Update your jewellery store account password.",
};

export default function ChangePasswordPage() {
  return (
    <div>
      <div className="mb-8">
        <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.25em] text-muted">
          Account Settings
        </p>

        <h1 className="font-serif text-3xl text-primary">
          Change Password
        </h1>

        <p className="mt-2 text-sm text-muted">
          Keep your account secure by using a strong, unique password.
        </p>
      </div>

      <ChangePasswordForm />
    </div>
  );
}
