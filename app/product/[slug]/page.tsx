import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { and, asc, eq, ne } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import ProductGallery from "@/components/ProductGallery";
import ProductPrice from "@/components/ProductPrice";
import ProductPurchase from "@/components/ProductPurchase";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!db) return { title: "Product | MyMumbai Fashion & Designs" };

  const [product] = await db.select({
    name: products.name,
    description: products.description,
    images: products.images,
  }).from(products)
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (!product) return { title: "Product not found | MyMumbai Fashion & Designs" };

  const description = product.description.trim().slice(0, 160)
    || `${product.name} from MyMumbai Fashion & Designs in Ampang, Malaysia.`;
  return {
    title: `${product.name} | MyMumbai Fashion & Designs`,
    description,
    openGraph: {
      title: product.name,
      description,
      images: product.images[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  await connection();
  if (!db) throw new Error("Cannot load catalog products: DATABASE_URL is not configured.");

  const { slug } = await params;
  const [product] = await db.select({
    id: products.id,
    name: products.name,
    price: products.price,
    salePrice: products.salePrice,
    description: products.description,
    ribbon: products.ribbon,
    images: products.images,
    categoryId: products.categoryId,
    categoryName: categories.name,
    categorySlug: categories.slug,
    stock: products.stock,
    sku: products.sku,
    sizes: products.sizes,
  }).from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.isActive, true)))
    .limit(1);
  if (!product) notFound();

  const relatedProducts = await db.select({
    name: products.name,
    slug: products.slug,
    price: products.price,
    salePrice: products.salePrice,
    image: products.images,
  }).from(products)
    .where(and(
      eq(products.categoryId, product.categoryId),
      eq(products.isActive, true),
      ne(products.slug, slug),
    ))
    .orderBy(asc(products.sortOrder))
    .limit(4);
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    category: product.categoryName,
    ...(product.salePrice === null && product.price === null ? {} : {
      offers: {
        "@type": "Offer",
        priceCurrency: "MYR",
        price: product.salePrice ?? product.price,
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
    }),
  };
    const rawPrice = product.salePrice ?? product.price;
    const unitPrice = rawPrice !== null && Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
      <article className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-y-1 text-xs text-[var(--charcoal)]/70 sm:mb-5 sm:text-sm">
          <Link href="/" className="underline-offset-4 hover:underline">Home</Link>
          <span aria-hidden="true" className="px-2">/</span>
          <Link href={`/${product.categorySlug}`} className="underline-offset-4 hover:underline">{product.categoryName}</Link>
          <span aria-hidden="true" className="px-2">/</span>
          <span aria-current="page" className="break-words">{product.name}</span>
        </nav>
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <ProductGallery name={product.name} images={product.images} />
          <div className="min-w-0">
            <h1 className="font-serif text-2xl font-bold text-[var(--maroon)] sm:text-3xl md:text-4xl">{product.name}</h1>
            {product.ribbon && (
              <p className="mt-3 inline-block bg-[var(--maroon)] px-3 py-1 text-sm text-white">
                {product.ribbon}
              </p>
            )}
            <ProductPrice price={product.price} salePrice={product.salePrice} className="mt-5 text-lg font-semibold text-[var(--maroon)]" />
            <p className="mt-3 text-sm text-[var(--charcoal)]/70">
              {product.stock > 0 ? "Available" : "Availability confirmed on enquiry"}
            </p>
            {product.description && <p className="mt-5 whitespace-pre-line leading-7">{product.description}</p>}
            
            <ProductPurchase
              name={product.name}
              slug={slug}
              sku={product.sku}
              sizes={product.sizes}
              unitPrice={unitPrice}
              image={product.images[0]}
            />
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section aria-labelledby="related-products-heading" className="mt-10 sm:mt-14">
            <h2 id="related-products-heading" className="font-serif text-2xl font-semibold text-[var(--maroon)] sm:text-3xl">
              More in {product.categoryName}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-5 sm:gap-4 md:grid-cols-4">
              {relatedProducts.map((related) => (
                <Link key={related.slug} href={`/product/${related.slug}`} className="overflow-hidden rounded border border-[var(--gold)]/40 bg-white">
                  <div className="relative aspect-[4/5] bg-[var(--ivory)]">
                    {related.image[0] && (
                      <Image src={related.image[0]} alt={related.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover" />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-2 font-medium">{related.name}</h3>
                    <ProductPrice price={related.price} salePrice={related.salePrice} className="mt-1 text-sm text-[var(--maroon)]" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
