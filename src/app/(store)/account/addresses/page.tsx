
import AddressManager from "@/components/account/AddressManager";

export default function AddressesPage() {
  return (
    <div>
      <div className="mb-8 border-b border-border pb-6">
        <p className="text-[10px] tracking-[0.25em] text-muted">
          YOUR ACCOUNT
        </p>

        <h1 className="mt-2 font-serif text-3xl text-primary">
          My Addresses
        </h1>

        <p className="mt-2 text-sm text-muted">
          Manage your saved delivery addresses.
        </p>
      </div>

      <AddressManager />
    </div>
  );
}
