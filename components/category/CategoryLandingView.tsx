import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductPrice from "@/components/ProductPrice";
import QuickAddToCartButton from "@/components/category/QuickAddToCartButton";
import SafeCategoryImage from "@/components/category/SafeCategoryImage";
import SubcategoryTileGrid from "@/components/category/SubcategoryTileGrid";
import HeroMarquee from "@/components/category/HeroMarquee";
import type { CategoryLandingData, CategorySort } from "@/lib/category-landing";

const SORT_OPTIONS: readonly { value: CategorySort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "name", label: "Name: A–Z" },
];

type Props = {
  data: CategoryLandingData;
  basePath: string;
  isCollectionsPage?: boolean;
};

export default function CategoryLandingView({
  data,
  basePath,
  isCollectionsPage = false,
}: Props) {
  const {
    category,
    parentCategory,
    subcategories,
    products,
    productCount,
    hasMore,
    page,
    sort,
    promoBanner,
  } = data;

  const hasSubcategories = subcategories.length > 0;

  function buildUrl(nextPage: number, nextSort: CategorySort) {
    const params = new URLSearchParams();
    if (nextSort !== "featured") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  const shopFilterHref = isCollectionsPage
    ? "/shop"
    : `/shop?category=${encodeURIComponent(category.slug)}`;

  const marqueeLabel = parentCategory
    ? parentCategory.name
    : isCollectionsPage
      ? "MyMumbai Curated"
      : "MyMumbai Collection";

  return (
    <div className="category-landing-page">
      <div className="mx-auto max-w-7xl px-4 pb-6 pt-3 sm:px-6 sm:pb-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center text-xs sm:text-sm text-[var(--charcoal)]/70"
        >
          <Link
            href="/"
            className="underline-offset-4 hover:text-[var(--maroon)] hover:underline"
          >
            Home
          </Link>
          {parentCategory && (
            <>
              <span aria-hidden="true" className="px-2">/</span>
              <Link
                href={`/${parentCategory.slug}`}
                className="underline-offset-4 hover:text-[var(--maroon)] hover:underline"
              >
                {parentCategory.name}
              </Link>
            </>
          )}
          <span aria-hidden="true" className="px-2">/</span>
          <span aria-current="page" className="font-medium text-[var(--maroon)]">
            {category.name}
          </span>
        </nav>

        {/* Category Hero Header: running line only */}
        <header className="category-hero-card">
          <HeroMarquee text={category.name} label={marqueeLabel} />

          <h1 className="sr-only">{category.name}</h1>

          
        </header>

        {/* Visual Subcategory Discovery Grid */}
        {hasSubcategories && (
          <SubcategoryTileGrid
            tiles={subcategories}
            filterHref={shopFilterHref}
            eyebrow={isCollectionsPage ? "Explore Departments" : "Shop by Category"}
            heading={
              isCollectionsPage
                ? "Browse All Collections"
                : `Explore ${category.name}`
            }
          />
        )}

        {/* Product section (leaf categories only) */}
        {!hasSubcategories && (
          <section
            aria-labelledby="category-products-heading"
            className="category-products-section"
          >
            <div className="category-products-toolbar">
              <div>
                <p className="category-section-eyebrow">Shop Products</p>
                <h2
                  id="category-products-heading"
                  className="category-section-title font-serif"
                >
                  {category.name}
                </h2>
              </div>

              {productCount > 0 && (
                <div
                  className="category-sort-bar"
                  role="group"
                  aria-label="Sort products"
                >
                  {SORT_OPTIONS.map((option) => {
                    const active = sort === option.value;
                    return (
                      <Link
                        key={option.value}
                        href={buildUrl(1, option.value)}
                        className="category-sort-pill"
                        data-active={active || undefined}
                        aria-current={active ? "true" : undefined}
                      >
                        {option.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {products.length > 0 ? (
              <>
                <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
                  {products.map((product) => (
                    <Link
                      key={product.slug}
                      href={`/product/${product.slug}`}
                      className="category-product-card group"
                    >
                      <div className="category-product-image">
                        <SafeCategoryImage
                          src={product.images[0]}
                          alt={product.name}
                          sizes="(max-width: 639px) 48vw, (max-width: 1023px) 31vw, 23vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          placeholderLabel="Image coming soon"
                        />
                        {product.ribbon && (
                          <span className="category-product-ribbon">
                            {product.ribbon}
                          </span>
                        )}
                      </div>

                      <div className="category-product-body">
                        {hasSubcategories && (
                          <p className="category-product-category">
                            {product.categoryName}
                          </p>
                        )}
                        <h3 className="category-product-name">{product.name}</h3>
                        <ProductPrice
                          price={product.price}
                          salePrice={product.salePrice}
                          className="category-product-price"
                        />
                        <p className="category-product-stock">
                          {product.stock > 0 ? "In stock" : "Available on enquiry"}
                        </p>
                        <QuickAddToCartButton
                          sku={product.id}
                          slug={product.slug}
                          name={product.name}
                          image={product.images[0]}
                          price={Number(product.salePrice ?? product.price ?? 0)}
                          disabled={product.stock <= 0}
                        />
                      </div>
                    </Link>
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 flex justify-center">
                    <Link
                      href={buildUrl(page + 1, sort)}
                      className="category-load-more"
                    >
                      Load More Products
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <div
                role="status"
                className="mt-6 rounded-xl border border-[var(--gold)]/45 bg-white px-5 py-10 text-center shadow-sm"
              >
                <p className="font-serif text-xl text-[var(--maroon)]">
                  Products are being added to this category.
                </p>
                <p className="mt-1.5 text-sm text-[var(--charcoal)]/70">
                  Contact our Ampang showroom on 012 561 0701 or explore our full
                  catalog.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/shop"
                    className="inline-flex min-h-11 items-center rounded-md bg-[var(--maroon)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#5c151f]"
                  >
                    Browse the shop
                  </Link>
                  <Link
                    href="/book-online"
                    className="inline-flex min-h-11 items-center rounded-md border border-[var(--maroon)] px-5 text-sm font-semibold text-[var(--maroon)] transition-colors hover:bg-[var(--ivory)]"
                  >
                    Enquire / Book Online
                  </Link>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Additional Category Gallery */}
        {category.additionalImages.length > 0 && (
          <section aria-label={`${category.name} gallery`} className="mt-12">
            <h2 className="mb-4 font-serif text-2xl font-semibold text-[var(--maroon)]">
              {category.name} Gallery
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {category.additionalImages.map((image, index) => (
                <div
                  key={`${image}-${index}`}
                  className="relative aspect-[4/3] overflow-hidden rounded-lg border border-[#ebe1d6] bg-[var(--ivory)]"
                >
                  <Image
                    src={image}
                    alt={`${category.name} image ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}