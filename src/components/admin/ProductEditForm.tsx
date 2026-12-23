"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

type CategoryOption = { id: number; name: string };
type ImageItem = { id: number; imageUrl: string; altText: string | null; isPrimary: boolean; sortOrder: number };
type ProductData = {
  id: number; name: string; slug: string; sku: string; description: string | null;
  shortDescription: string | null; categoryId: number; price: string;
  compareAtPrice: string | null; costPrice: string | null; material: string | null;
  metalType: string | null; purity: string | null; weight: string | null;
  gender: string | null; occasion: string | null; isActive: boolean;
  isFeatured: boolean; isNew: boolean; isBestSeller: boolean;
  quantity: number; reserved: number; reorderLevel: number; images: ImageItem[];
};

const inputClass = "mt-1 w-full rounded-xl border border-[#E9E1D8] bg-white px-3 py-2.5 text-sm text-[#30201F] outline-none focus:border-[#CBA879] focus:ring-2 focus:ring-[#D9B98C]/30";
const labelClass = "block text-sm font-medium text-[#6F5B4B]";
const sectionClass = "rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-6";

export default function ProductEditForm({ product, categories }: { product: ProductData; categories: CategoryOption[] }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: product.name, slug: product.slug, sku: product.sku,
    description: product.description ?? "", shortDescription: product.shortDescription ?? "",
    categoryId: String(product.categoryId), price: product.price,
    compareAtPrice: product.compareAtPrice ?? "", costPrice: product.costPrice ?? "",
    material: product.material ?? "", metalType: product.metalType ?? "",
    purity: product.purity ?? "", weight: product.weight ?? "",
    gender: product.gender ?? "", occasion: product.occasion ?? "",
    quantity: String(product.quantity), reserved: String(product.reserved),
    reorderLevel: String(product.reorderLevel), isActive: product.isActive,
    isFeatured: product.isFeatured, isNew: product.isNew, isBestSeller: product.isBestSeller,
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function change(field: keyof typeof form, value: string | boolean) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          ...form, categoryId: Number(form.categoryId), price: Number(form.price),
          compareAtPrice: form.compareAtPrice === "" ? null : Number(form.compareAtPrice),
          costPrice: form.costPrice === "" ? null : Number(form.costPrice),
          weight: form.weight === "" ? null : Number(form.weight),
          quantity: Number(form.quantity), reserved: Number(form.reserved), reorderLevel: Number(form.reorderLevel),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to save product.");
      setMessage(data.message || "Product saved successfully.");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "An unexpected error occurred."); }
    finally { setSaving(false); }
  }

  async function archive() {
    const confirmed = window.confirm(`Archive "${product.name}"? It will become inactive and will be kept for order history.`);
    if (!confirmed) return;
    setDeleting(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to archive product.");
      router.push("/admin/products"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to archive product."); setDeleting(false); }
  }

  async function deleteProduct() {
    const confirmed = window.confirm(
      `Permanently delete "${product.name}"? This cannot be undone. Products linked to order history may not be deletable.`
    );

    if (!confirmed) return;

    setDeleting(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/products/${product.id}/delete`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete product.");
      }

      router.replace("/admin/products");
      router.refresh();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to permanently delete product."
      );

      setDeleting(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}

      <section className={sectionClass}>
        <h2 className="mb-5 text-lg font-semibold text-[#30201F]">Basic Information</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className={labelClass}>Product Name<input required className={inputClass} value={form.name} onChange={e=>change("name",e.target.value)} /></label>
          <label className={labelClass}>SKU<input required className={inputClass} value={form.sku} onChange={e=>change("sku",e.target.value)} /></label>
          <label className={labelClass}>Slug<input required className={inputClass} value={form.slug} onChange={e=>change("slug",e.target.value)} /></label>
          <label className={labelClass}>Category<select required className={inputClass} value={form.categoryId} onChange={e=>change("categoryId",e.target.value)}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className={`${labelClass} md:col-span-2`}>Short Description<textarea rows={2} className={inputClass} value={form.shortDescription} onChange={e=>change("shortDescription",e.target.value)} /></label>
          <label className={`${labelClass} md:col-span-2`}>Description<textarea rows={4} className={inputClass} value={form.description} onChange={e=>change("description",e.target.value)} /></label>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="mb-5 text-lg font-semibold text-[#30201F]">Pricing</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label className={labelClass}>Selling Price (₹)<input required min="0" step="0.01" type="number" className={inputClass} value={form.price} onChange={e=>change("price",e.target.value)} /></label>
          <label className={labelClass}>Compare-at Price (₹)<input min="0" step="0.01" type="number" className={inputClass} value={form.compareAtPrice} onChange={e=>change("compareAtPrice",e.target.value)} /></label>
          <label className={labelClass}>Cost Price (₹)<input min="0" step="0.01" type="number" className={inputClass} value={form.costPrice} onChange={e=>change("costPrice",e.target.value)} /></label>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="mb-5 text-lg font-semibold text-[#30201F]">Jewellery Attributes</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label className={labelClass}>Material<input className={inputClass} value={form.material} onChange={e=>change("material",e.target.value)} /></label>
          <label className={labelClass}>Metal Type<input className={inputClass} value={form.metalType} onChange={e=>change("metalType",e.target.value)} /></label>
          <label className={labelClass}>Purity<input className={inputClass} value={form.purity} onChange={e=>change("purity",e.target.value)} /></label>
          <label className={labelClass}>Weight (g)<input min="0" step="0.001" type="number" className={inputClass} value={form.weight} onChange={e=>change("weight",e.target.value)} /></label>
          <label className={labelClass}>Gender<input className={inputClass} value={form.gender} onChange={e=>change("gender",e.target.value)} /></label>
          <label className={labelClass}>Occasion<input className={inputClass} value={form.occasion} onChange={e=>change("occasion",e.target.value)} /></label>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="mb-5 text-lg font-semibold text-[#30201F]">Inventory</h2>
        <p className="mb-4 text-xs text-[#927B68]">Reserved units are managed by orders. Do not lower reserved quantity unless reservations have been handled.</p>
        <div className="grid gap-4 md:grid-cols-3">
          <label className={labelClass}>Total Quantity<input required min="0" step="1" type="number" className={inputClass} value={form.quantity} onChange={e=>change("quantity",e.target.value)} /></label>
          <label className={labelClass}>Reserved Quantity<input required min="0" step="1" type="number" className={inputClass} value={form.reserved} onChange={e=>change("reserved",e.target.value)} /></label>
          <label className={labelClass}>Reorder Level<input required min="0" step="1" type="number" className={inputClass} value={form.reorderLevel} onChange={e=>change("reorderLevel",e.target.value)} /></label>
        </div>
        <p className="mt-3 text-sm text-[#927B68]">Available stock: {Math.max(0, Number(form.quantity)-Number(form.reserved))}</p>
      </section>

      <section className={sectionClass}>
        <h2 className="mb-5 text-lg font-semibold text-[#30201F]">Images</h2>
        {product.images?.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{product.images.map(image=><div key={image.id} className="rounded-xl border border-[#E9E1D8] p-2"><div className="relative h-36 w-full">
  <Image
    src={image.imageUrl}
    alt={image.altText || product.name}
    fill
    sizes="(max-width: 640px) 50vw, 25vw"
    className="rounded-lg object-contain"
  />
</div><p className="mt-2 text-xs text-[#927B68]">{image.isPrimary ? "Primary image" : `Image · order ${image.sortOrder}`}</p></div>)}</div> : <p className="text-sm text-[#927B68]">No images uploaded for this product.</p>}
        <p className="mt-3 text-xs text-[#927B68]">Image upload, removal, and primary-image selection will be handled in a dedicated image management step.</p>
      </section>

      <section className={sectionClass}>
        <h2 className="mb-5 text-lg font-semibold text-[#30201F]">Visibility & Labels</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {([["isActive","Active (visible in store)"],["isFeatured","Featured product"],["isNew","New product"],["isBestSeller","Best seller"]] as const).map(([key,label])=><label key={key} className="flex items-center gap-3 rounded-xl border border-[#E9E1D8] px-4 py-3 text-sm text-[#30201F]"><input type="checkbox" className="h-4 w-4 accent-[#B88A54]" checked={form[key]} onChange={e=>change(key,e.target.checked)} />{label}</label>)}
        </div>
      </section>

      <div className="sticky bottom-3 flex flex-wrap justify-between gap-3 rounded-2xl border border-[#E9E1D8] bg-[#FAF8F5]/95 p-3 backdrop-blur">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={deleting || saving}
            onClick={archive}
            className="rounded-xl border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-50 disabled:opacity-50"
          >
            {deleting ? "Processing…" : "Archive Product"}
          </button>
          <button
            type="button"
            disabled={deleting || saving}
            onClick={deleteProduct}
            className="rounded-xl border border-red-300 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete Product"}
          </button>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={()=>router.push("/admin/products")} className="rounded-xl border border-[#E9E1D8] bg-white px-4 py-2.5 text-sm font-semibold text-[#6F5B4B]">Cancel</button>
          <button type="submit" disabled={saving || deleting} className="rounded-xl bg-[#D9B98C] px-5 py-2.5 text-sm font-semibold text-[#30201F] transition hover:bg-[#CBA879] disabled:opacity-50">{saving ? "Saving…" : "Save Changes"}</button>
        </div>
      </div>
    </form>
  );
}
