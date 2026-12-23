
"use client";

import { useMemo, useRef, useState } from "react";

type Category = {
  id: number;
  name: string;
};

type ProductFormProps = {
  categories: Category[];
};

type ProductImagePreview = {
  id: string;
  file: File;
  preview: string;
};

type FormData = {
  name: string;
  sku: string;
  slug: string;
  categoryId: string;
  description: string;
  shortDescription: string;
  sellingPrice: string;
  discountedPrice: string;
  costPrice: string;
  material: string;
  metalType: string;
  purity: string;
  weight: string;
  gender: string;
  occasion: string;
  stock: string;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  isBestSeller: boolean;
  offerType: string;
  customOfferLabel: string;
  offerStart: string;
  offerEnd: string;
  isOfferActive: boolean;
};

const initialForm: FormData = {
  name: "",
  sku: "",
  slug: "",
  categoryId: "",
  description: "",
  shortDescription: "",
  sellingPrice: "",
  discountedPrice: "",
  costPrice: "",
  material: "",
  metalType: "",
  purity: "",
  weight: "",
  gender: "",
  occasion: "",
  stock: "0",
  isActive: true,
  isFeatured: false,
  isNew: false,
  isBestSeller: false,
  offerType: "",
  customOfferLabel: "",
  offerStart: "",
  offerEnd: "",
  isOfferActive: false,
};

const inputClass =
  "w-full rounded-xl border border-[#E9E1D8] bg-white px-4 py-3 text-sm text-[#30201F] outline-none transition placeholder:text-[#B4A496] focus:border-[#927B68] focus:ring-2 focus:ring-[#927B68]/10";

const labelClass = "mb-2 block text-sm font-medium text-[#51433B]";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <div>
      <label className={labelClass}>
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

export default function ProductForm({ categories }: ProductFormProps) {
  const [form, setForm] = useState<FormData>(initialForm);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [images, setImages] = useState<ProductImagePreview[]>([]);
  const [primaryImageId, setPrimaryImageId] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [createdProductId, setCreatedProductId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const discountPercentage = useMemo(() => {
    const selling = Number(form.sellingPrice);
    const discounted = Number(form.discountedPrice);

    if (!selling || !discounted || discounted <= selling || selling <= 0) {
      return 0;
    }

    return Math.round(((discounted - selling) / discounted) * 100);
  }, [form.sellingPrice, form.discountedPrice]);

  const updateField = <K extends keyof FormData>(
    field: K,
    value: FormData[K]
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleNameChange = (value: string) => {
    setForm((previous) => ({
      ...previous,
      name: value,
      slug: slugManuallyEdited ? previous.slug : slugify(value),
    }));
  };

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    setImageError("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxSize = 30 * 1024 * 1024;

    const validFiles: File[] = [];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setImageError("Only JPG, PNG, and WebP images are allowed.");
        continue;
      }

      if (file.size > maxSize) {
        setImageError(`${file.name} "Each image must be 30MB or less.".`);
        continue;
      }

      validFiles.push(file);
    }

    const remainingSlots = Math.max(0, 10 - images.length);
    const filesToAdd = validFiles.slice(0, remainingSlots);

    if (validFiles.length > remainingSlots) {
      setImageError("You can upload a maximum of 10 product images.");
    }

    const newImages = filesToAdd.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((previous) => [...previous, ...newImages]);

    if (!primaryImageId && newImages.length > 0) {
      setPrimaryImageId(newImages[0].id);
    }

    event.target.value = "";
  };

  const removeImage = (id: string) => {
    const imageToRemove = images.find((image) => image.id === id);

    if (imageToRemove) {
      URL.revokeObjectURL(imageToRemove.preview);
    }

    const remainingImages = images.filter((image) => image.id !== id);
    setImages(remainingImages);

    if (primaryImageId === id) {
      setPrimaryImageId(remainingImages[0]?.id ?? null);
    }
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setSubmitMessage("");

    if (!form.categoryId) {
      alert("Please select a product category.");
      return;
    }

    if (images.length === 0) {
      alert("Please upload at least one product image.");
      return;
    }

    if (!primaryImageId) {
      alert("Please select a primary product image.");
      return;
    }

    const selling = Number(form.sellingPrice);
    const discounted = Number(form.discountedPrice);

    if (!Number.isFinite(selling) || selling <= 0) {
      alert("Please enter a valid selling price.");
      return;
    }

    if (form.discountedPrice && discounted <= selling) {
      alert("Discounted display price must be higher than the selling price.");
      return;
    }

    if (form.isOfferActive && !form.offerType) {
      alert("Please select an offer type.");
      return;
    }

    if (
      form.isOfferActive &&
      form.offerType === "Custom" &&
      !form.customOfferLabel.trim()
    ) {
      alert("Please enter a custom offer label.");
      return;
    }

    if (
      form.isOfferActive &&
      form.offerStart &&
      form.offerEnd &&
      new Date(form.offerEnd) <= new Date(form.offerStart)
    ) {
      alert("Offer end date must be after the start date.");
      return;
    }

    setIsSaving(true);

    try {
      let productId = createdProductId;

      // Create the product only once. If image upload previously failed,
      // retry image upload for the already-created product instead.
      if (productId === null) {
        const productResponse = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });

        const productResult = await productResponse.json();

        if (!productResponse.ok) {
          setSubmitMessage(
            productResult.message || "Failed to create product."
          );
          return;
        }

        productId = Number(productResult.product?.id);

        if (!Number.isInteger(productId) || productId <= 0) {
          setSubmitMessage(
            "Product was created, but the server did not return a valid product ID."
          );
          return;
        }

        setCreatedProductId(productId);
      }

      const imageFormData = new FormData();
      images.forEach((image) => {
        imageFormData.append("files", image.file);
        imageFormData.append("imageIds", image.id);
      });
      imageFormData.append("primaryImageId", primaryImageId);

      const imageResponse = await fetch(
        `/api/admin/products/${productId}/images`,
        {
          method: "POST",
          body: imageFormData,
        }
      );

      const imageResult = await imageResponse.json();

      if (!imageResponse.ok) {
        setSubmitMessage(
          `Product details and stock were saved, but image upload failed: ${
            imageResult.message || "Unknown upload error."
          } You can click Save Product again to retry image upload without creating a duplicate product.`
        );
        return;
      }

      setSubmitMessage(
        `Product "${form.name.trim()}" and ${images.length} image(s) were saved successfully. Offer metadata is not persisted yet.`
      );
    } catch (error) {
      console.error("Product submission error:", error);
      setSubmitMessage(
        createdProductId !== null
          ? "Image upload could not be completed. Your product is already created. Click Save Product again to retry the image upload."
          : "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Information */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#30201F]">
            Basic Information
          </h2>
          <p className="mt-1 text-sm text-[#927B68]">
            Add the product name, SKU, category, and description.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="Product Name" required>
            <input
              required
              value={form.name}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder="e.g. Gold Plated Floral Ring"
              className={inputClass}
            />
          </Field>

          <Field label="SKU" required>
            <input
              required
              value={form.sku}
              onChange={(event) => updateField("sku", event.target.value)}
              placeholder="e.g. SBR-RNG-001"
              className={inputClass}
            />
          </Field>

          <Field label="Product Slug" required>
            <input
              required
              value={form.slug}
              onChange={(event) => {
                setSlugManuallyEdited(true);
                updateField("slug", slugify(event.target.value));
              }}
              placeholder="gold-plated-floral-ring"
              className={inputClass}
            />
          </Field>

          <Field label="Category" required>
            <select
              required
              value={form.categoryId}
              onChange={(event) =>
                updateField("categoryId", event.target.value)
              }
              className={inputClass}
            >
              <option value="">Select Category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>

          <div className="md:col-span-2">
            <Field label="Short Description">
              <textarea
                rows={2}
                value={form.shortDescription}
                onChange={(event) =>
                  updateField("shortDescription", event.target.value)
                }
                placeholder="A short product summary..."
                className={inputClass}
              />
            </Field>
          </div>

          <div className="md:col-span-2">
            <Field label="Full Description">
              <textarea
                rows={5}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Describe the jewellery product..."
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </section>

      {/* Product Images */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#30201F]">
            Product Images
          </h2>
          <p className="mt-1 text-sm text-[#927B68]">
            Upload up to 10 images. The primary image appears first on the
            storefront.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleImageSelection}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8CABC] bg-[#FAF8F5] px-6 py-10 text-center transition hover:border-[#927B68] hover:bg-[#F5F0E9]"
        >
          <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl text-[#927B68]">
            +
          </span>

          <span className="text-sm font-semibold text-[#30201F]">
            Click to upload product images
          </span>

          <span className="mt-2 text-xs text-[#927B68]">
            JPG, PNG or WebP · Each image must be 30MB or less.
          </span>
        </button>

        {imageError && (
          <p className="mt-3 text-sm text-red-600">{imageError}</p>
        )}

        {images.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {images.map((image) => (
              <div
                key={image.id}
                className={`overflow-hidden rounded-xl border ${
                  primaryImageId === image.id
                    ? "border-[#927B68] ring-2 ring-[#927B68]/20"
                    : "border-[#E9E1D8]"
                }`}
              >
                <div className="relative aspect-square bg-[#FAF8F5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.preview}
                    alt={image.file.name}
                    className="h-full w-full object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => removeImage(image.id)}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-sm text-white transition hover:bg-red-600"
                    aria-label="Remove image"
                  >
                    ×
                  </button>

                  {primaryImageId === image.id && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-[#30201F] px-2.5 py-1 text-xs font-medium text-white">
                      Primary Image
                    </span>
                  )}
                </div>

                <div className="p-3">
                  <p className="truncate text-xs text-[#927B68]">
                    {image.file.name}
                  </p>

                  {primaryImageId !== image.id && (
                    <button
                      type="button"
                      onClick={() => setPrimaryImageId(image.id)}
                      className="mt-2 text-xs font-medium text-[#30201F] underline underline-offset-2 hover:text-[#927B68]"
                    >
                      Set as primary
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-4 text-xs text-[#927B68]">
          {images.length} / 10 images selected
        </p>
      </section>

      {/* Pricing */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#30201F]">
            Product Pricing
          </h2>
          <p className="mt-1 text-sm text-[#927B68]">
            Set the selling price and the strikethrough display price.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Field label="Selling Price (₹)" required>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={form.sellingPrice}
              onChange={(event) =>
                updateField("sellingPrice", event.target.value)
              }
              placeholder="3299"
              className={inputClass}
            />
            <p className="mt-2 text-xs text-[#927B68]">
              Actual price customers pay.
            </p>
          </Field>

          <Field label="Discounted Price (₹)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.discountedPrice}
              onChange={(event) =>
                updateField("discountedPrice", event.target.value)
              }
              placeholder="3666"
              className={inputClass}
            />
            <p className="mt-2 text-xs text-[#927B68]">
              Original price displayed with strikethrough.
            </p>
          </Field>

          <Field label="Cost Price (₹)">
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.costPrice}
              onChange={(event) => updateField("costPrice", event.target.value)}
              placeholder="2000"
              className={inputClass}
            />
            <p className="mt-2 text-xs text-[#927B68]">
              Internal product cost.
            </p>
          </Field>
        </div>

        {discountPercentage > 0 && (
          <div className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-emerald-700">
                  Storefront Price Preview
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="text-xl font-semibold text-[#30201F]">
                    ₹{Number(form.sellingPrice).toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-[#927B68] line-through">
                    ₹{Number(form.discountedPrice).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <span className="rounded-full bg-emerald-100 px-3 py-1.5 text-sm font-semibold text-emerald-700">
                {discountPercentage}% OFF
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Offer & Promotion */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#30201F]">
              Offer & Promotion
            </h2>
            <p className="mt-1 text-sm text-[#927B68]">
              Add promotional labels to your product.
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] px-4 py-3">
            <input
              type="checkbox"
              checked={form.isOfferActive}
              onChange={(event) =>
                updateField("isOfferActive", event.target.checked)
              }
              className="h-4 w-4 accent-[#927B68]"
            />
            <span className="text-sm font-medium text-[#30201F]">
              Enable Offer
            </span>
          </label>
        </div>

        {form.isOfferActive ? (
          <div className="space-y-5">
            <Field label="Offer Type" required>
              <select
                required
                value={form.offerType}
                onChange={(event) =>
                  updateField("offerType", event.target.value)
                }
                className={inputClass}
              >
                <option value="">Select Offer Type</option>
                <option value="Limited Time Offer">Limited Time Offer</option>
                <option value="Last Deal Sale">Last Deal Sale</option>
                <option value="Sale">Sale</option>
                <option value="Best Deal">Best Deal</option>
                <option value="Special Offer">Special Offer</option>
                <option value="Festive Sale">Festive Sale</option>
                <option value="Clearance Sale">Clearance Sale</option>
                <option value="Custom">Custom Offer Label</option>
              </select>
            </Field>

            {form.offerType === "Custom" && (
              <Field label="Custom Offer Label" required>
                <input
                  required
                  value={form.customOfferLabel}
                  onChange={(event) =>
                    updateField("customOfferLabel", event.target.value)
                  }
                  placeholder="e.g. Wedding Special"
                  className={inputClass}
                />
              </Field>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Offer Start Date & Time">
                <input
                  type="datetime-local"
                  value={form.offerStart}
                  onChange={(event) =>
                    updateField("offerStart", event.target.value)
                  }
                  className={inputClass}
                />
              </Field>

              <Field label="Offer End Date & Time">
                <input
                  type="datetime-local"
                  value={form.offerEnd}
                  onChange={(event) =>
                    updateField("offerEnd", event.target.value)
                  }
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] p-4">
              <p className="mb-2 text-xs font-medium text-[#927B68]">
                Offer Badge Preview
              </p>
              <span className="inline-flex rounded-full bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-600">
                {form.offerType === "Custom"
                  ? form.customOfferLabel || "Custom Offer"
                  : form.offerType || "Offer Label"}
              </span>
            </div>
          </div>
        ) : (
          <p className="rounded-xl bg-[#FAF8F5] p-4 text-sm text-[#927B68]">
            Offers are currently disabled for this product.
          </p>
        )}
      </section>

      {/* Jewellery Details */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#30201F]">
            Jewellery Details
          </h2>
          <p className="mt-1 text-sm text-[#927B68]">
            Add material and product specifications.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Field label="Material">
            <input
              value={form.material}
              onChange={(event) => updateField("material", event.target.value)}
              placeholder="e.g. Gold, Silver"
              className={inputClass}
            />
          </Field>

          <Field label="Metal Type">
            <input
              value={form.metalType}
              onChange={(event) => updateField("metalType", event.target.value)}
              placeholder="e.g. Yellow Gold"
              className={inputClass}
            />
          </Field>

          <Field label="Purity">
            <input
              value={form.purity}
              onChange={(event) => updateField("purity", event.target.value)}
              placeholder="e.g. 18K, 925"
              className={inputClass}
            />
          </Field>

          <Field label="Weight (grams)">
            <input
              type="number"
              min="0"
              step="0.001"
              value={form.weight}
              onChange={(event) => updateField("weight", event.target.value)}
              placeholder="e.g. 4.5"
              className={inputClass}
            />
          </Field>

          <Field label="Gender">
            <select
              value={form.gender}
              onChange={(event) => updateField("gender", event.target.value)}
              className={inputClass}
            >
              <option value="">Select Gender</option>
              <option value="Women">Women</option>
              <option value="Men">Men</option>
              <option value="Unisex">Unisex</option>
              <option value="Kids">Kids</option>
            </select>
          </Field>

          <Field label="Occasion">
            <input
              value={form.occasion}
              onChange={(event) => updateField("occasion", event.target.value)}
              placeholder="e.g. Wedding, Daily Wear"
              className={inputClass}
            />
          </Field>
        </div>
      </section>

      {/* Inventory */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#30201F]">Inventory</h2>
          <p className="mt-1 text-sm text-[#927B68]">
            Set the initial stock quantity.
          </p>
        </div>

        <div className="max-w-sm">
          <Field label="Initial Stock Quantity">
            <input
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={(event) => updateField("stock", event.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </section>

      {/* Product Visibility */}
      <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-[#30201F]">
            Product Visibility
          </h2>
          <p className="mt-1 text-sm text-[#927B68]">
            Configure how this product appears on your store.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(
            [
              ["isActive", "Active", "Product is visible on the storefront."],
              ["isFeatured", "Featured", "Highlight this product."],
              ["isNew", "New Arrival", "Mark as a new product."],
              ["isBestSeller", "Best Seller", "Mark as a best-selling product."],
            ] as const
          ).map(([field, title, description]) => (
            <label
              key={field}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] p-4"
            >
              <input
                type="checkbox"
                checked={form[field]}
                onChange={(event) => updateField(field, event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#927B68]"
              />
              <div>
                <p className="text-sm font-medium text-[#30201F]">{title}</p>
                <p className="mt-1 text-xs text-[#927B68]">{description}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      {submitMessage && (
        <p
          role="status"
          className="rounded-xl border border-[#E9E1D8] bg-[#FAF8F5] p-4 text-sm text-[#51433B]"
        >
          {submitMessage}
        </p>
      )}

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => {
            images.forEach((image) => URL.revokeObjectURL(image.preview));
            setImages([]);
            setPrimaryImageId(null);
            setForm(initialForm);
            setSlugManuallyEdited(false);
            setImageError("");
          }}
          className="rounded-xl border border-[#E9E1D8] bg-white px-6 py-3 text-sm font-medium text-[#51433B] transition hover:bg-[#FAF8F5]"
        >
          Reset Form
        </button>

        <button
          type="submit"
          disabled={isSaving}
          className="rounded-xl bg-[#30201F] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#51433B] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving Product..." : "Save Product"}
        </button>
      </div>
    </form>
  );
}
