import { Suspense } from "react";

import { getNewArrivals } from "@/services/product.service";
import ProductFilters from "@/components/products/ProductFilters";

function NewArrivalsLoading() {
  return (
    <section className="section-container animate-pulse py-12">
      <div className="mx-auto h-10 w-56 rounded bg-secondary" />
      <div className="mx-auto mt-4 h-4 w-72 max-w-full rounded bg-secondary" />

      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index}>
            <div className="aspect-square rounded-sm bg-secondary" />
            <div className="mt-3 h-4 w-3/4 rounded bg-secondary" />
            <div className="mt-2 h-4 w-1/3 rounded bg-secondary" />
          </div>
        ))}
      </div>
    </section>
  );
}

async function NewArrivalsContent() {
  // Fetch all products marked as New in Admin.
  const products = await getNewArrivals(100);

  return (
    <main className="min-h-screen">
      {/* Page Heading */}
      <section className="section-container pt-10 pb-6 sm:pt-14 sm:pb-8">
        <div className="text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">
            Fresh From Our Collection
          </span>

          <h1 className="mt-2 font-serif text-4xl text-foreground sm:text-5xl">
            New Arrivals
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted">
            Discover the latest additions to our jewellery collection.
            Find your new favourite piece, crafted for every style and occasion.
          </p>
        </div>
      </section>

      {/* New Arrivals Products */}
      {products.length > 0 ? (
        <ProductFilters products={products} />
      ) : (
        <section className="section-container py-16 text-center">
          <h2 className="font-serif text-2xl text-foreground">
            No New Arrivals Yet
          </h2>

          <p className="mt-3 text-sm text-muted">
            We are preparing something beautiful. Please check back soon.
          </p>
        </section>
      )}
    </main>
  );
}

export default function NewArrivalsPage() {
  return (
    <Suspense fallback={<NewArrivalsLoading />}>
      <NewArrivalsContent />
    </Suspense>
  );
}
