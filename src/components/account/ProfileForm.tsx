
"use client";

import { useState } from "react";

interface Profile {
  name: string;
  email: string;
  phone: string;
  emailVerified: boolean;
  phoneVerified: boolean;
}

export default function ProfileForm({
  initialProfile,
}: {
  initialProfile: Profile;
}) {
  const [name, setName] = useState(initialProfile.name);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isChanged =
    name.trim() !== initialProfile.name ||
    phone.trim() !== initialProfile.phone;

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!isChanged) return;

    setLoading(true);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, phone }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile.");
      }

      setMessage(data.message);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-border bg-white p-6 md:p-8"
    >
      <div className="mb-7 border-b border-border pb-5">
        <h3 className="font-serif text-xl text-primary">
          Personal Details
        </h3>

        <p className="mt-1 text-xs text-muted">
          Your information is securely stored with your account.
        </p>
      </div>

      <div className="space-y-6">
        <div>
          <label
            htmlFor="profile-name"
            className="mb-2 block text-xs font-medium text-foreground"
          >
            Full Name
          </label>

          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={80}
            required
            className="w-full border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
          />
        </div>

        <div>
          <label
            htmlFor="profile-email"
            className="mb-2 block text-xs font-medium text-foreground"
          >
            Email Address
          </label>

          <input
            id="profile-email"
            type="email"
            value={initialProfile.email}
            readOnly
            className="w-full cursor-not-allowed border border-border bg-[#F5F2EE] px-4 py-3 text-sm text-muted outline-none"
          />

          <p className="mt-2 text-xs text-muted">
            {initialProfile.emailVerified
              ? "Your email address is verified."
              : "Your email address is not verified."}
          </p>
        </div>

        <div>
          <label
            htmlFor="profile-phone"
            className="mb-2 block text-xs font-medium text-foreground"
          >
            Phone Number
          </label>

          <input
            id="profile-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={30}
            placeholder="Enter your phone number"
            className="w-full border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary"
          />

          <p className="mt-2 text-xs text-muted">
            {initialProfile.phoneVerified
              ? "Your phone number is verified."
              : "Your phone number has not been verified."}
          </p>
        </div>
      </div>

      {message && (
        <p className="mt-6 border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-6 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={!isChanged || loading}
          className="bg-primary px-7 py-3 text-xs font-medium tracking-wider text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "SAVING..." : "SAVE CHANGES"}
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => {
            setName(initialProfile.name);
            setPhone(initialProfile.phone);
            setMessage("");
            setError("");
          }}
          className="px-4 py-3 text-xs tracking-wider text-muted transition-colors hover:text-primary disabled:opacity-50"
        >
          CANCEL
        </button>
      </div>
    </form>
  );
}
