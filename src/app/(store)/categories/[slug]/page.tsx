import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { db } from "@/lib/db";
import { categories } from "@/data/categories";
import {
  getCategoryBySlug,
  getProductsByCategory,
} from "@/services/product.service";

import ProductFilters from "@/components/products/ProductFilters";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

interface WebBanner {
  title: string;
  desktopImage: string;
  mobileImage: string | null;
  subtitle: string | null;
  showTitle: boolean;
}

const CATEGORY_PLACEMENTS: Record<string, string> = {
  rings: "RINGS",
  earrings: "EARRINGS",
  necklaces: "NECKLACES",
  pendants: "NECKLACES",
  bracelets: "BRACELETS",
  mangalsutra: "MANGALSUTRA",
  gifting: "GIFTING",
  collections: "COLLECTIONS",
};

// Generate category routes.
export function generateStaticParams() {
  return categories.map((category) => ({
    slug: category.slug,
  }));
}

function CategoryLoading() {
  return (
    <div className="section-container animate-pulse py-10">
      <div className="h-4 w-32 rounded bg-secondary" />

      {/* Banner Skeleton */}
      <div className="mt-6 h-100 rounded-sm bg-secondary sm:h-300px lg:h-380px" />

      <div className="mx-auto mt-12 h-8 w-48 rounded bg-secondary" />
      <div className="mx-auto mt-4 h-4 w-72 max-w-full rounded bg-secondary" />
    </div>
  );
}

async function getActiveCategoryBanner(
  placement: string
): Promise<WebBanner | null> {
  try {
    const result = await db.query(
      `
      SELECT
        "title",
        "desktopImage",
        "mobileImage",
        "subtitle",
        "showTitle"
      FROM "WebBanner"
      WHERE
        "placement" = $1
        AND "isPublished" = TRUE
        AND "isHidden" = FALSE
        AND (
          "startsAt" IS NULL
          OR "startsAt" <= CURRENT_TIMESTAMP
        )
        AND (
          "endsAt" IS NULL
          OR "endsAt" > CURRENT_TIMESTAMP
        )
      ORDER BY
        "priority" ASC,
        "createdAt" DESC
      LIMIT 1
      `,
      [placement]
    );

    return result.rows[0] ?? null;
  } catch (error) {
    console.error("Failed to fetch category banner:", error);
    return null;
  }
}

async function CategoryContent({
  params,
}: CategoryPageProps) {
  const { slug } = await params;

  const [category, categoryProducts] = await Promise.all([
    getCategoryBySlug(slug),
    getProductsByCategory(slug),
  ]);

  if (!category) {
    notFound();
  }

  const placement = CATEGORY_PLACEMENTS[slug.toLowerCase()];

  const activeBanner = placement
    ? await getActiveCategoryBanner(placement)
    : null;

  const desktopBannerImage =
    activeBanner?.desktopImage || category.bannerImage;

  const mobileBannerImage =
    activeBanner?.mobileImage || desktopBannerImage;

  // Display the banner title only when enabled in Admin.
  const shouldShowBannerTitle =
    activeBanner?.showTitle === true &&
    Boolean(activeBanner.title?.trim());

  return (
    <main className="min-h-screen">
      {/* Breadcrumb */}
      <section className="section-container pt-5 pb-4">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-muted"
        >
          <Link
            href="/"
            className="transition-colors hover:text-primary"
          >
            Home
          </Link>

          <span>/</span>

          <span className="font-medium text-foreground">
            {category.name}
          </span>
        </nav>
      </section>

      {/* Dynamic Category Banner */}
      <section className="section-container">
        <div className="relative w-full overflow-hidden rounded-sm bg-secondary">
          {/* Mobile Banner - Visible Below 640px */}
          <div className="block sm:hidden">
            <Image
              src={mobileBannerImage}
              alt={`${category.name} jewellery collection`}
              width={750}
              height={1000}
              priority
              unoptimized
              sizes="100vw"
              className="h-100 w-full object-cover"
            />
          </div>

          {/* Desktop Banner - Visible At 640px And Above */}
          <div className="hidden sm:block">
            <Image
              src={desktopBannerImage}
              alt={`${category.name} jewellery collection`}
              width={1920}
              height={600}
              priority
              unoptimized
              sizes="100vw"
              className="h-220px w-full object-cover sm:h-300px lg:h-380px"
            />
          </div>

          {/* Banner Overlay - Only When Title Is Enabled */}
          {shouldShowBannerTitle && (
            <>
              <div className="pointer-events-none absolute inset-0 bg-black/15" />

              {/* Admin Banner Title */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 text-center">
                <h1 className="font-serif text-4xl text-white sm:text-5xl lg:text-6xl">
                  {activeBanner.title}
                </h1>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Category Introduction */}
      <section className="section-container py-10 sm:py-14">
        <div className="text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">
            Explore Our Collection
          </span>

          <h2 className="section-heading mt-2">
            {category.name}
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">
            Discover beautiful{" "}
            {category.name.toLowerCase()} designed to complement
            every style and occasion.
          </p>
        </div>
      </section>

      {/* Database Products */}
      <ProductFilters products={categoryProducts} />
    </main>
  );
}

export default function CategoryPage({
  params,
}: CategoryPageProps) {
  return (
    <Suspense fallback={<CategoryLoading />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}