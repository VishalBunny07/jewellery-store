"use client";

import { useState } from "react";
import Image from "next/image";

type ImageItem = { id: number; imageUrl: string; altText: string | null; isPrimary: boolean; sortOrder: number };

export default function ProductImageManager({ productId, productName, initialImages }: { productId: number; productName: string; initialImages: ImageItem[] }) {
  const [images, setImages] = useState<ImageItem[]>([...initialImages].sort((a,b)=>a.sortOrder-b.sortOrder));
  const [uploading, setUploading] = useState(false);
  const [busyImageId, setBusyImageId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    if (files.length > 10) { setError("Select up to 10 images per upload."); return; }
    setUploading(true); setError(""); setMessage("");
    try {
      const formData = new FormData();
      const ids = Array.from(files, () => crypto.randomUUID());
      Array.from(files).forEach((file,index)=> { formData.append("files",file); formData.append("imageIds",ids[index]); });
      formData.append("primaryImageId", ids[0]);
      const response = await fetch(`/api/admin/products/${productId}/images`, { method:"POST", body:formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Image upload failed.");
      setImages(current => [...current, ...(data.images as ImageItem[])].sort((a,b)=>a.sortOrder-b.sortOrder));
      setMessage(data.message || "Images uploaded.");
    } catch (e) { setError(e instanceof Error ? e.message : "Image upload failed."); }
    finally { setUploading(false); }
  }

  async function setPrimary(imageId: number) {
    setBusyImageId(imageId); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${productId}/images`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify({action:"set-primary",imageId}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not set primary image.");
      setImages(current=>current.map(image=>({...image,isPrimary:image.id===imageId})));
      setMessage(data.message || "Primary image changed.");
    } catch(e) { setError(e instanceof Error ? e.message : "Could not set primary image."); }
    finally { setBusyImageId(null); }
  }

  async function remove(imageId: number) {
    if (!window.confirm("Remove this image from the product?")) return;
    setBusyImageId(imageId); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/products/${productId}/images`, { method:"DELETE", headers:{"Content-Type":"application/json"}, body:JSON.stringify({imageId}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not remove image.");
      setImages(current=> {
        const removed=current.find(image=>image.id===imageId);
        let next=current.filter(image=>image.id!==imageId).sort((a,b)=>a.sortOrder-b.sortOrder).map((image,index)=>({...image,sortOrder:index}));
        if (removed?.isPrimary && next.length) next=next.map((image,index)=>({...image,isPrimary:index===0}));
        return next;
      });
      setMessage(data.message || "Image removed.");
    } catch(e) { setError(e instanceof Error ? e.message : "Could not remove image."); }
    finally { setBusyImageId(null); }
  }

  async function move(imageId: number, direction: -1 | 1) {
    const current=[...images].sort((a,b)=>a.sortOrder-b.sortOrder);
    const index=current.findIndex(image=>image.id===imageId); const target=index+direction;
    if (index<0 || target<0 || target>=current.length) return;
    [current[index],current[target]]=[current[target],current[index]];
    setBusyImageId(imageId); setError(""); setMessage("");
    try {
      const response=await fetch(`/api/admin/products/${productId}/images`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"reorder",imageIds:current.map(image=>image.id)})});
      const data=await response.json(); if(!response.ok) throw new Error(data.message||"Could not reorder images.");
      setImages(current.map((image,sortOrder)=>({...image,sortOrder})));
      setMessage(data.message||"Image order updated.");
    } catch(e) { setError(e instanceof Error?e.message:"Could not reorder images."); }
    finally { setBusyImageId(null); }
  }

  return <section className="rounded-2xl border border-[#E9E1D8] bg-white p-5 md:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-semibold text-[#30201F]">Images</h2><p className="mt-1 text-xs text-[#927B68]">Set the primary image, remove images, or adjust their display order.</p></div>
      <label className="cursor-pointer rounded-xl bg-[#D9B98C] px-4 py-2.5 text-sm font-semibold text-[#30201F] hover:bg-[#CBA879]">
        {uploading ? "Uploading…" : "Upload images"}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading||busyImageId!==null} className="sr-only" onChange={event=>{void upload(event.target.files);event.currentTarget.value="";}} />
      </label>
    </div>
    {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
    {images.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{[...images].sort((a,b)=>a.sortOrder-b.sortOrder).map((image,index)=><div key={image.id} className="rounded-xl border border-[#E9E1D8] p-2">
      <div className="relative h-36 w-full"><Image src={image.imageUrl} alt={image.altText||productName} fill sizes="(max-width:640px) 50vw,25vw" className="rounded-lg object-contain" /></div>
      <p className="mt-2 text-xs font-semibold text-[#927B68]">{image.isPrimary?"★ Primary image":`Image ${index+1}`}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {!image.isPrimary && <button type="button" disabled={busyImageId!==null||uploading} onClick={()=>void setPrimary(image.id)} className="rounded-lg border border-[#E9E1D8] px-2 py-1 text-xs text-[#6F5B4B] disabled:opacity-50">Set primary</button>}
        <button type="button" disabled={busyImageId!==null||uploading||index===0} onClick={()=>void move(image.id,-1)} aria-label="Move image up" className="rounded-lg border border-[#E9E1D8] px-2 py-1 text-xs disabled:opacity-40">↑</button>
        <button type="button" disabled={busyImageId!==null||uploading||index===images.length-1} onClick={()=>void move(image.id,1)} aria-label="Move image down" className="rounded-lg border border-[#E9E1D8] px-2 py-1 text-xs disabled:opacity-40">↓</button>
        <button type="button" disabled={busyImageId!==null||uploading} onClick={()=>void remove(image.id)} className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 disabled:opacity-50">{busyImageId===image.id?"Working…":"Remove"}</button>
      </div>
    </div>)}</div> : <p className="text-sm text-[#927B68]">No images uploaded for this product.</p>}
  </section>;
}
