"use client";

import { useEffect, useState } from "react";

type StoreSettings = {
  storeName: string;
  storeEmail: string;
  storePhone: string;
  storeAddress: string;
  currency: string;

  shippingFee: string;
  freeShippingThreshold: string;

  codEnabled: boolean;
  razorpayEnabled: boolean;

  taxPercentage: string;
  invoicePrefix: string;

  metaTitle: string;
  metaDescription: string;
};

const defaultSettings: StoreSettings = {
  storeName: "Sanketbhai Jewellery",
  storeEmail: "",
  storePhone: "",
  storeAddress: "",
  currency: "INR",

  shippingFee: "0",
  freeShippingThreshold: "0",

  codEnabled: true,
  razorpayEnabled: true,

  taxPercentage: "0",
  invoicePrefix: "SBJ",

  metaTitle: "Sanketbhai Jewellery",
  metaDescription: "",
};

const sections = [
  { id: "store", label: "Store Details", description: "Basic store information" },
  { id: "shipping", label: "Shipping", description: "Delivery charges and thresholds" },
  { id: "payments", label: "Payments", description: "Available payment methods" },
  { id: "tax", label: "Tax & Invoice", description: "Tax and invoice configuration" },
  { id: "seo", label: "SEO", description: "Default search engine metadata" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<StoreSettings>(defaultSettings);
  const [activeSection, setActiveSection] = useState("store");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch("/api/admin/settings");

        if (!response.ok) {
          throw new Error("Failed to load settings.");
        }

        const data = await response.json();

        setSettings({
          ...defaultSettings,
          ...data.settings,
        });
      } catch (error) {
        console.error(error);
        setMessage("Unable to load settings.");
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  function updateField<K extends keyof StoreSettings>(
    key: K,
    value: StoreSettings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function saveSettings() {
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ settings }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save settings.");
      }

      setSettings({
        ...defaultSettings,
        ...data.settings,
      });

      setMessage("Settings saved successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  }

  function inputField(
    label: string,
    key: keyof StoreSettings,
    placeholder = "",
    type = "text"
  ) {
    return (
      <div className="space-y-2">
        <label className="block text-sm font-medium text-[#51443B]">
          {label}
        </label>

        <input
          type={type}
          value={String(settings[key])}
          onChange={(event) =>
            updateField(key, event.target.value as StoreSettings[typeof key])
          }
          placeholder={placeholder}
          className="w-full rounded-xl border border-[#E7DED3] bg-white px-4 py-3 text-sm text-[#29221E] outline-none transition focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/10"
        />
      </div>
    );
  }

  function toggleField(
    label: string,
    description: string,
    key: "codEnabled" | "razorpayEnabled"
  ) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E7DED3] bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-[#29221E]">{label}</p>
          <p className="mt-1 text-xs text-[#8A7B6D]">{description}</p>
        </div>

        <button
          type="button"
          onClick={() => updateField(key, !settings[key])}
          aria-pressed={settings[key]}
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${
            settings[key] ? "bg-[#B08D57]" : "bg-[#D6CCC0]"
          }`}
        >
          <span
            className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
              settings[key] ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>
    );
  }

  function renderSection() {
    switch (activeSection) {
      case "store":
        return (
          <div className="grid gap-5 sm:grid-cols-2">
            {inputField("Store Name", "storeName", "Sanketbhai Jewellery")}
            {inputField("Store Email", "storeEmail", "support@example.com", "email")}
            {inputField("Store Phone", "storePhone", "+91 00000 00000")}
            {inputField("Currency", "currency", "INR")}
            <div className="sm:col-span-2">
              {inputField("Store Address", "storeAddress", "Enter store address")}
            </div>
          </div>
        );

      case "shipping":
        return (
          <div className="grid gap-5 sm:grid-cols-2">
            {inputField("Shipping Fee (₹)", "shippingFee", "0", "number")}
            {inputField(
              "Free Shipping Threshold (₹)",
              "freeShippingThreshold",
              "0",
              "number"
            )}
          </div>
        );

      case "payments":
        return (
          <div className="space-y-4">
            {toggleField(
              "Cash on Delivery",
              "Allow customers to place COD orders.",
              "codEnabled"
            )}

            {toggleField(
              "Razorpay",
              "Allow online payments through Razorpay.",
              "razorpayEnabled"
            )}

            <p className="rounded-xl bg-[#F8F6F2] p-4 text-xs leading-5 text-[#8A7B6D]">
              Razorpay API keys and secret credentials should be configured
              securely on the server and must never be stored in this public
              settings object.
            </p>
          </div>
        );

      case "tax":
        return (
          <div className="grid gap-5 sm:grid-cols-2">
            {inputField("Tax Percentage (%)", "taxPercentage", "0", "number")}
            {inputField("Invoice Prefix", "invoicePrefix", "SBJ")}
          </div>
        );

      case "seo":
        return (
          <div className="space-y-5">
            {inputField("Default Meta Title", "metaTitle", "Sanketbhai Jewellery")}

            <div className="space-y-2">
              <label className="block text-sm font-medium text-[#51443B]">
                Default Meta Description
              </label>

              <textarea
                value={settings.metaDescription}
                onChange={(event) =>
                  updateField("metaDescription", event.target.value)
                }
                rows={4}
                placeholder="Write your default SEO description..."
                className="w-full resize-none rounded-xl border border-[#E7DED3] bg-white px-4 py-3 text-sm text-[#29221E] outline-none transition focus:border-[#B08D57] focus:ring-2 focus:ring-[#B08D57]/10"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B08D57]">
              Configuration
            </p>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#29221E] sm:text-3xl">
              Store Settings
            </h1>

            <p className="mt-2 text-sm text-[#8A7B6D]">
              Manage your jewellery store configuration.
            </p>
          </div>

          <button
            type="button"
            onClick={saveSettings}
            disabled={saving || loading}
            className="rounded-xl bg-[#6B4F35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#543D29] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-xl border border-[#E7DED3] bg-white px-4 py-3 text-sm text-[#6B4F35]">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-[#E7DED3] bg-white p-8 text-sm text-[#8A7B6D]">
            Loading settings...
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
            <aside className="h-fit rounded-2xl border border-[#E7DED3] bg-white p-3">
              <div className="px-3 py-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A18F7D]">
                  General
                </p>
              </div>

              <div className="space-y-1">
                {sections.map((section) => {
                  const active = activeSection === section.id;

                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSection(section.id)}
                      className={`w-full rounded-xl px-3 py-3 text-left transition ${
                        active
                          ? "bg-[#F5EFE6] text-[#6B4F35]"
                          : "text-[#6D6258] hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <p className="text-sm font-semibold">{section.label}</p>
                      <p className="mt-1 text-xs opacity-70">
                        {section.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="rounded-2xl border border-[#E7DED3] bg-white">
              <div className="border-b border-[#EEE6DC] px-5 py-5 sm:px-7">
                <h2 className="text-lg font-semibold text-[#29221E]">
                  {sections.find((section) => section.id === activeSection)?.label}
                </h2>

                <p className="mt-1 text-sm text-[#8A7B6D]">
                  {sections.find((section) => section.id === activeSection)?.description}
                </p>
              </div>

              <div className="p-5 sm:p-7">{renderSection()}</div>

              <div className="flex justify-end border-t border-[#EEE6DC] px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={saveSettings}
                  disabled={saving}
                  className="rounded-xl bg-[#6B4F35] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#543D29] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}