
"use client";

import { useState } from "react";

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isPasswordValid =
    newPassword.length >= 8 && newPassword.length <= 128;

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill in all password fields.");
      return;
    }

    if (!isPasswordValid) {
      setError("New password must contain between 8 and 128 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Your new password must be different from your current password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/account/change-password", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to change password.");
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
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

  function renderPasswordField(
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    visible: boolean,
    toggleVisibility: () => void,
    autoComplete: string
  ) {
    return (
      <div>
        <label
          htmlFor={id}
          className="mb-2 block text-xs font-medium text-foreground"
        >
          {label}
        </label>

        <div className="relative">
          <input
            id={id}
            type={visible ? "text" : "password"}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            autoComplete={autoComplete}
            className="w-full border border-border bg-background px-4 py-3 pr-20 text-sm text-foreground outline-none transition-colors focus:border-primary"
          />

          <button
            type="button"
            onClick={toggleVisibility}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-4 text-[10px] font-medium tracking-wider text-muted hover:text-primary"
          >
            {visible ? "HIDE" : "SHOW"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-border bg-white p-6 md:p-8"
    >
      <div className="mb-7 border-b border-border pb-5">
        <h3 className="font-serif text-xl text-primary">
          Change Password
        </h3>

        <p className="mt-1 text-xs text-muted">
          Update your password regularly to keep your account secure.
        </p>
      </div>

      <div className="max-w-xl space-y-6">
        {renderPasswordField(
          "current-password",
          "Current Password",
          currentPassword,
          setCurrentPassword,
          showCurrent,
          () => setShowCurrent(!showCurrent),
          "current-password"
        )}

        {renderPasswordField(
          "new-password",
          "New Password",
          newPassword,
          setNewPassword,
          showNew,
          () => setShowNew(!showNew),
          "new-password"
        )}

        <div className="text-xs text-muted">
          Your password must contain between 8 and 128 characters.
        </div>

        {renderPasswordField(
          "confirm-password",
          "Confirm New Password",
          confirmPassword,
          setConfirmPassword,
          showConfirm,
          () => setShowConfirm(!showConfirm),
          "new-password"
        )}
      </div>

      {message && (
        <p
          role="status"
          className="mt-6 border border-green-200 bg-green-50 p-3 text-sm text-green-800"
        >
          {message}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-8">
        <button
          type="submit"
          disabled={loading}
          className="bg-primary px-7 py-3 text-xs font-medium tracking-wider text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "UPDATING..." : "UPDATE PASSWORD"}
        </button>
      </div>
    </form>
  );
}
