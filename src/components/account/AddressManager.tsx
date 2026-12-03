
"use client";

import { useCallback, useEffect, useId, useState } from "react";
import {
  indianStates,
  getCitiesByState,
} from "@/lib/locations/india";

type Address = {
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
  createdAt: string;
  updatedAt: string;
};

type AddressFormData = {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  state: string;
  stateCode: string;
  postalCode: string;
  country: string;
  addressType: "HOME" | "WORK" | "OTHER";
  isDefault: boolean;
};

type DropdownOption = {
  value: string;
  label: string;
};

const emptyForm: AddressFormData = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  landmark: "",
  city: "",
  state: "",
  stateCode: "",
  postalCode: "",
  country: "India",
  addressType: "HOME",
  isDefault: false,
};

const inputClass =
  "w-full border border-border bg-white px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary";

const labelClass =
  "mb-2 block text-[10px] font-medium tracking-[0.15em] text-muted";

/* Searchable dropdown */

function SearchableDropdown({
  label,
  value,
  options,
  placeholder,
  disabled = false,
  onSelect,
}: {
  label: string;
  value: string;
  options: DropdownOption[];
  placeholder: string;
  disabled?: boolean;
  onSelect: (value: string) => void;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const listboxId = useId();

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(query.toLowerCase())
  );

  function handleSelect(option: DropdownOption) {
    setQuery(option.label);
    setOpen(false);
    onSelect(option.value);
  }

  return (
    <div className="relative">
      <label className={labelClass}>{label}</label>

      <div className="relative">
        <input
          type="text"
          value={open ? query : value}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          className={`${inputClass} pr-10 disabled:cursor-not-allowed disabled:bg-[#F5F2ED] disabled:text-muted`}
          onFocus={() => {
            setQuery(value);
            setOpen(true);
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
          }}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-haspopup="listbox"
        />

        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </div>

      {open && !disabled && (
            <div
                id={listboxId}
                role="listbox"
                className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto border border-border bg-white shadow-lg"
                >
          {filteredOptions.length > 0 ? (
            filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={value === option.value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(option)}
                className={`block w-full px-4 py-3 text-left text-sm transition-colors hover:bg-[#F8F4ED] ${
                  value === option.value
                    ? "bg-[#F8F4ED] font-medium text-primary"
                    : "text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))
          ) : (
            <p className="px-4 py-3 text-sm text-muted">
              No results found.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* Main address manager */

export default function AddressManager() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [limit, setLimit] = useState(5);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AddressFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);

  const fetchAddresses = useCallback(async () => {
    try {
      const response = await fetch("/api/account/addresses", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load your addresses.");
      }

      setAddresses(data.addresses || []);
      setLimit(data.limit || 5);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadAddresses() {
      try {
        const response = await fetch("/api/account/addresses", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your addresses.");
        }

        if (active) {
          setAddresses(data.addresses || []);
          setLimit(data.limit || 5);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAddresses();

    return () => {
      active = false;
    };
  }, []);

  /* Open add form */

  function openAddForm() {
    if (addresses.length >= limit) return;

    setEditingId(null);
    setForm({
      ...emptyForm,
      isDefault: addresses.length === 0,
    });
    setFormError("");
    setMessage("");
    setFormOpen(true);
  }

  /* Open edit form */

  function openEditForm(address: Address) {
    const matchingState = indianStates.find(
      (item) => item.name.toLowerCase() === address.state.toLowerCase()
    );

    const matchingCity = matchingState
      ? getCitiesByState(matchingState.isoCode).some(
          (item) => item.name.toLowerCase() === address.city.toLowerCase()
        )
      : false;

    setEditingId(address.id);

    setForm({
      fullName: address.fullName,
      phone: address.phone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 || "",
      landmark: address.landmark || "",
      city: matchingCity ? address.city : "",
      state: address.state,
      stateCode: matchingState?.isoCode || "",
      postalCode: address.postalCode,
      country: "India",
      addressType: address.addressType,
      isDefault: address.isDefault,
    });

    setFormError("");
    setMessage("");
    setFormOpen(true);
  }

  /* Close form */

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  /* Update form field */

  function updateField<K extends keyof AddressFormData>(
    field: K,
    value: AddressFormData[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  /* State selection */

  function handleStateChange(stateCode: string) {
    const selectedState = indianStates.find(
      (item) => item.isoCode === stateCode
    );

    setForm((previous) => ({
      ...previous,
      stateCode,
      state: selectedState?.name || "",
      city: "",
    }));
  }

  /* City selection */

  function handleCityChange(city: string) {
    updateField("city", city);
  }

  /* Submit address */

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setFormError("");
    setMessage("");

    try {
      if (!form.stateCode || !form.city || !form.state) {
        throw new Error("Please select a valid state and city.");
      }

      const endpoint = editingId
        ? `/api/account/addresses/${editingId}`
        : "/api/account/addresses";

      // stateCode is only used by the frontend.
      // The database continues storing the full state name.
      const payload = {
        fullName: form.fullName,
        phone: form.phone,
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2,
        landmark: form.landmark,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        country: "India",
        addressType: form.addressType,
        isDefault: form.isDefault,
      };

      const response = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save this address.");
      }

      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      setMessage(
        editingId
          ? "Address updated successfully."
          : "Address added successfully."
      );

      await fetchAddresses();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  /* Set default address */

  async function handleSetDefault(id: number) {
    setActionId(id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/account/addresses/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isDefault: true }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update default address.");
      }

      setMessage("Default address updated successfully.");
      await fetchAddresses();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update default address."
      );
    } finally {
      setActionId(null);
    }
  }

  /* Delete address */

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`/api/account/addresses/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete this address.");
      }

      setMessage("Address deleted successfully.");
      await fetchAddresses();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete this address."
      );
    } finally {
      setDeletingId(null);
    }
  }

  /* Format address */

  function formatAddress(address: Address) {
    return [
      address.addressLine1,
      address.addressLine2,
      address.landmark,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ]
      .filter(Boolean)
      .join(", ");
  }

  /* Dropdown options */

  const stateOptions: DropdownOption[] = indianStates.map((item) => ({
    value: item.isoCode,
    label: item.name,
  }));

  const cityOptions: DropdownOption[] = form.stateCode
    ? getCitiesByState(form.stateCode).map((item) => ({
        value: item.name,
        label: item.name,
      }))
    : [];

  const selectedState = indianStates.find(
    (item) => item.isoCode === form.stateCode
  );

  return (
    <div>
      {/* Address count and actions */}

      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-muted">
            {addresses.length} of {limit} saved addresses
          </p>

          <div className="mt-3 h-1.5 w-40 overflow-hidden bg-[#F1ECE5]">
            <div
              className="h-full bg-primary transition-all"
              style={{
                width: `${Math.min((addresses.length / limit) * 100, 100)}%`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          disabled={addresses.length >= limit || loading}
          className="inline-flex items-center justify-center bg-primary px-6 py-3 text-xs tracking-[0.12em] text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          + ADD NEW ADDRESS
        </button>
      </div>

      {addresses.length >= limit && !loading && (
        <p className="mb-5 border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-800">
          You have reached the maximum limit of {limit} saved addresses.
          Delete an existing address to add another one.
        </p>
      )}

      {/* Notifications */}

      {message && (
        <div className="mb-5 border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            type="button"
            onClick={fetchAddresses}
            className="ml-2 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading */}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="animate-pulse border border-border bg-white p-6"
            >
              <div className="h-4 w-36 bg-[#F1ECE5]" />
              <div className="mt-4 h-4 w-52 bg-[#F1ECE5]" />
              <div className="mt-3 h-4 w-full bg-[#F1ECE5]" />
              <div className="mt-6 h-8 w-32 bg-[#F1ECE5]" />
            </div>
          ))}
        </div>
      ) : addresses.length === 0 ? (
        /* Empty state */

        <div className="border border-border bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#F8F4ED]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              className="h-9 w-9 text-primary"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
          </div>

          <h2 className="mt-6 font-serif text-2xl text-primary">
            No Saved Addresses
          </h2>

          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
            Add your delivery address to make your future jewellery
            purchases easier.
          </p>

          <button
            type="button"
            onClick={openAddForm}
            className="mt-8 bg-primary px-8 py-3 text-xs tracking-[0.15em] text-white transition-colors hover:bg-primary-dark"
          >
            ADD YOUR FIRST ADDRESS
          </button>
        </div>
      ) : (
        /* Address cards */

        <div className="grid gap-4">
          {addresses.map((address) => (
            <div
              key={address.id}
              className="border border-border bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#F8F4ED] px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-primary">
                    {address.addressType}
                  </span>

                  {address.isDefault && (
                    <span className="bg-green-50 px-3 py-1.5 text-[10px] font-medium tracking-[0.12em] text-green-700">
                      DEFAULT ADDRESS
                    </span>
                  )}
                </div>

                <span className="text-xs text-muted">
                  {address.fullName}
                </span>
              </div>

              <p className="mt-5 text-sm font-medium text-foreground">
                {address.fullName}
              </p>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                {formatAddress(address)}
              </p>

              <p className="mt-2 text-sm text-muted">
                Phone: {address.phone}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => openEditForm(address)}
                  className="text-xs font-medium tracking-wider text-primary transition-colors hover:text-[#A17D49]"
                >
                  EDIT
                </button>

                {!address.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(address.id)}
                    disabled={actionId === address.id}
                    className="text-xs font-medium tracking-wider text-primary transition-colors hover:text-[#A17D49] disabled:opacity-50"
                  >
                    {actionId === address.id
                      ? "UPDATING..."
                      : "SET AS DEFAULT"}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(address.id)}
                  disabled={deletingId === address.id}
                  className="text-xs font-medium tracking-wider text-red-600 transition-colors hover:text-red-800 disabled:opacity-50"
                >
                  {deletingId === address.id ? "DELETING..." : "DELETE"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit form */}

      {formOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#FAF7F2] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-[#FAF7F2] px-6 py-5 sm:px-8">
              <div>
                <p className="text-[10px] tracking-[0.2em] text-muted">
                  YOUR ACCOUNT
                </p>

                <h2 className="mt-1 font-serif text-2xl text-primary">
                  {editingId ? "Edit Address" : "Add New Address"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close address form"
                className="text-2xl text-muted transition-colors hover:text-primary disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
              {formError && (
                <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {formError}
                </div>
              )}

              {/* Personal details */}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>FULL NAME *</label>
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={form.fullName}
                    onChange={(e) =>
                      updateField("fullName", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter full name"
                  />
                </div>

                <div>
                  <label className={labelClass}>PHONE NUMBER *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) =>
                      updateField("phone", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              {/* Street address */}

              <div>
                <label className={labelClass}>ADDRESS LINE 1 *</label>
                <input
                  required
                  maxLength={200}
                  value={form.addressLine1}
                  onChange={(e) =>
                    updateField("addressLine1", e.target.value)
                  }
                  className={inputClass}
                  placeholder="House number, building, street"
                />
              </div>

              <div>
                <label className={labelClass}>ADDRESS LINE 2</label>
                <input
                  maxLength={200}
                  value={form.addressLine2}
                  onChange={(e) =>
                    updateField("addressLine2", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Area, locality (optional)"
                />
              </div>

              <div>
                <label className={labelClass}>LANDMARK</label>
                <input
                  maxLength={150}
                  value={form.landmark}
                  onChange={(e) =>
                    updateField("landmark", e.target.value)
                  }
                  className={inputClass}
                  placeholder="Nearby landmark (optional)"
                />
              </div>

              {/* State and City */}

              <div className="grid gap-5 sm:grid-cols-2">
                <SearchableDropdown
                  label="STATE / UNION TERRITORY *"
                  value={selectedState?.name || ""}
                  options={stateOptions}
                  placeholder="Search or select state"
                  onSelect={handleStateChange}
                />

                <SearchableDropdown
                  label="CITY / TOWN *"
                  value={form.city}
                  options={cityOptions}
                  placeholder={
                    form.stateCode
                      ? "Search or select city"
                      : "Select state first"
                  }
                  disabled={!form.stateCode}
                  onSelect={handleCityChange}
                />
              </div>

              {/* Postal code and country */}

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>PIN CODE *</label>
                  <input
                    required
                    minLength={3}
                    maxLength={12}
                    value={form.postalCode}
                    onChange={(e) =>
                      updateField("postalCode", e.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter PIN code"
                  />
                </div>

                <div>
                  <label className={labelClass}>COUNTRY</label>
                  <input
                    value="India"
                    readOnly
                    className={`${inputClass} cursor-not-allowed bg-[#F5F2ED]`}
                  />
                </div>
              </div>

              {/* Address type */}

              <div>
                <label className={labelClass}>ADDRESS TYPE *</label>

                <div className="grid grid-cols-3 gap-3">
                  {(["HOME", "WORK", "OTHER"] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => updateField("addressType", type)}
                      className={`border px-3 py-3 text-xs tracking-wider transition-colors ${
                        form.addressType === type
                          ? "border-primary bg-primary text-white"
                          : "border-border bg-white text-muted hover:border-primary"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Default address */}

              <label className="flex cursor-pointer items-center gap-3 border-t border-border pt-5 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) =>
                    updateField("isDefault", e.target.checked)
                  }
                  className="h-4 w-4 accent-[#702C3B]"
                />
                Set as my default delivery address
              </label>

              {/* Form actions */}

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="border border-border bg-white px-7 py-3 text-xs tracking-wider text-foreground transition-colors hover:border-primary disabled:opacity-50"
                >
                  CANCEL
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-primary px-8 py-3 text-xs tracking-wider text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "SAVING..."
                    : editingId
                      ? "UPDATE ADDRESS"
                      : "SAVE ADDRESS"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
