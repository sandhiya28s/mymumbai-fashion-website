import Image from "next/image";
import Link from "next/link";
import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import ProductPrice from "@/components/ProductPrice";

const PAGE_SIZE = 24;

function getCategoryBranchIds(rootId: string, allCategories: { id: string; parentId: string | null }[]): string[] {
  const ids = new Set<string>([rootId]);
  let foundNewChild = true;
  while (foundNewChild) {
    foundNewChild = false;
    for (const category of allCategories) {
      if (category.parentId && ids.has(category.parentId) && !ids.has(category.id)) {
        ids.add(category.id);
        foundNewChild = true;
      }
    }
  }
  return Array.from(ids);
}

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function CategoryPage({ params, searchParams }: Props) {
  await connection();
  if (!db) throw new Error("Cannot load catalog categories: DATABASE_URL is not configured.");

  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const pageValue = Array.isArray(query.page) ? query.page[0] : query.page;
  const requestedPage = Number.parseInt(pageValue ?? "1", 10);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const [category] = await db.select().from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.isActive, true)))
    .limit(1);
  if (!category) notFound();

  const activeCategories = await db.select({
    id: categories.id,
    name: categories.name,
    slug: categories.slug,
    parentId: categories.parentId,
    image: categories.image,
    sortOrder: categories.sortOrder,
  }).from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder));

  const childCategories = category.parentId === null
    ? activeCategories.filter((child) => child.parentId === category.id)
    : [];
  const parentCategory = category.parentId === null
    ? undefined
    : activeCategories.find((parent) => parent.id === category.parentId);

  // Resolve all category IDs in the branch (parent + all descendants)
  const branchCategoryIds = getCategoryBranchIds(category.id, activeCategories);

  const [countRow] = await db.select({ value: count() })
    .from(products)
    .where(and(inArray(products.categoryId, branchCategoryIds), eq(products.isActive, true)));
  const productCount = countRow?.value ?? 0;

  const showSubcategories = category.parentId === null && productCount === 0 && childCategories.length > 0;

  const listedProducts = showSubcategories
    ? []
    : await db.select({
      name: products.name,
      slug: products.slug,
      price: products.price,
      salePrice: products.salePrice,
      images: products.images,
      ribbon: products.ribbon,
      sortOrder: products.sortOrder,
    }).from(products)
      .where(and(inArray(products.categoryId, branchCategoryIds), eq(products.isActive, true)))
      .orderBy(asc(products.sortOrder))
      .limit(page * PAGE_SIZE);

  const hasMore = !showSubcategories && listedProducts.length < productCount;

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[var(--charcoal)]/70">
        <Link href="/" className="underline-offset-4 hover:underline">Home</Link>
        {parentCategory && (
          <>
            <span aria-hidden="true" className="px-2">/</span>
            <Link href={`/${parentCategory.slug}`} className="underline-offset-4 hover:underline">
              {parentCategory.name}
            </Link>
          </>
        )}
        <span aria-hidden="true" className="px-2">/</span>
        <span aria-current="page">{category.name}</span>
      </nav>
      {category.bannerImage && (
        <div className="relative mb-7 aspect-[16/6] overflow-hidden rounded bg-[var(--ivory)]">
          <Image src={category.bannerImage} alt="" fill sizes="100vw" className="object-cover" />
        </div>
      )}
      <h1 className="font-serif text-4xl font-bold text-[var(--maroon)]">{category.name}</h1>
      {category.description && <p className="mt-3 max-w-3xl whitespace-pre-line leading-7 text-[var(--charcoal)]/80">{category.description}</p>}
      <p className="mt-2 text-sm text-[var(--charcoal)]/70">
        {productCount} {productCount === 1 ? "product" : "products"}
      </p>

      {showSubcategories ? (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {childCategories.map((child) => (
            <Link
              key={child.id}
              href={`/${child.slug}`}
              className="group relative aspect-[4/5] overflow-hidden border border-[var(--gold)]/40 bg-white"
            >
              {child.image && (
                <Image
                  src={child.image}
                  alt={child.name}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-black/55 px-3 py-3 font-medium text-white">
                {child.name}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {listedProducts.map((product) => {
              return (
                <Link
                  key={product.slug}
                  href={`/product/${product.slug}`}
                  className="group overflow-hidden border border-[var(--gold)]/40 bg-white"
                >
                  <div className="relative aspect-[4/5] overflow-hidden bg-white">
                    {product.images[0] && (
                      <Image
                        src={product.images[0]}
                        alt={product.name}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    {product.ribbon && (
                      <span className="absolute left-2 top-2 bg-[var(--maroon)] px-2 py-1 text-xs text-white">
                        {product.ribbon}
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <h2 className="font-medium text-[var(--charcoal)]">{product.name}</h2>
                    <ProductPrice price={product.price} salePrice={product.salePrice} className="mt-1 text-sm text-[var(--charcoal)]" />
                  </div>
                </Link>
              );
            })}
          </div>
          {hasMore && (
            <div className="mt-8 flex justify-center">
              <Link
                href={`/${slug}?page=${page + 1}`}
                className="inline-flex min-h-11 items-center border border-[var(--maroon)] px-6 py-2 font-medium text-[var(--maroon)]"
              >
                Load More
              </Link>
            </div>
          )}
          {productCount === 0 && (
            <div role="status" className="mt-8 rounded border border-[var(--gold)]/40 bg-white px-5 py-10 text-center">
              <p className="font-serif text-xl text-[var(--maroon)]">Products are being added to this category.</p>
              <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center rounded bg-[var(--maroon)] px-5 text-white">
                Browse the shop
              </Link>
            </div>
          )}
        </>
      )}
      {category.additionalImages.length > 0 && (
        <section aria-label={`${category.name} gallery`} className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {category.additionalImages.map((image, index) => (
            <div key={`${image}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded bg-[var(--ivory)]">
              <Image src={image} alt={`${category.name} image ${index + 1}`} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
            </div>
          ))}
        </section>
      )}
    </section>
  );
}
