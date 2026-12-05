
"use client";

import { useEffect, useState } from "react";

export interface CheckoutAddressData {
  id: number;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  addressType: "HOME" | "WORK" | "OTHER";
  isDefault: boolean;
}

interface CheckoutAddressProps {
  selectedAddressId: number | null;
  onSelectAddress: (address: CheckoutAddressData) => void;
}

export default function CheckoutAddress({
  selectedAddressId,
  onSelectAddress,
}: CheckoutAddressProps) {
  const [addresses, setAddresses] = useState<CheckoutAddressData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAddresses() {
      try {
        const response = await fetch("/api/account/addresses", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load addresses.");
        }

        if (!active) return;

        const savedAddresses: CheckoutAddressData[] = data.addresses ?? [];
        setAddresses(savedAddresses);

        const selected =
          savedAddresses.find(
            (address) => address.id === selectedAddressId
          ) ??
          savedAddresses.find((address) => address.isDefault) ??
          savedAddresses[0];

        if (selected) {
          onSelectAddress(selected);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your saved addresses."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAddresses();

    return () => {
      active = false;
    };
    }, [selectedAddressId, onSelectAddress]);

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 p-5 text-sm text-gray-500">
        Loading your saved addresses...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="ml-2 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (addresses.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center">
        <p className="font-medium text-gray-900">
          No saved delivery addresses
        </p>
        <p className="mt-1 text-sm text-gray-500">
          Add an address to continue with your order.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {addresses.map((address) => {
        const selected = selectedAddressId === address.id;

        return (
          <button
            key={address.id}
            type="button"
            onClick={() => onSelectAddress(address)}
            aria-pressed={selected}
            className={`w-full rounded-xl border p-4 text-left transition ${
              selected
                ? "border-[#8B1E3F] bg-[#8B1E3F]/5"
                : "border-gray-200 hover:border-gray-400"
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  selected
                    ? "border-[#8B1E3F]"
                    : "border-gray-400"
                }`}
              >
                {selected && (
                  <span className="h-2 w-2 rounded-full bg-[#8B1E3F]" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-gray-900">
                    {address.fullName}
                  </span>

                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    {address.addressType}
                  </span>

                  {address.isDefault && (
                    <span className="rounded-full bg-[#8B1E3F]/10 px-2 py-0.5 text-xs text-[#8B1E3F]">
                      Default
                    </span>
                  )}
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-600">
                  {address.addressLine1}
                  {address.addressLine2 &&
                    `, ${address.addressLine2}`}
                  {address.landmark && `, ${address.landmark}`}
                  {`, ${address.city}, ${address.state} - ${address.postalCode}, ${address.country}`}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {address.phone}
                </p>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
