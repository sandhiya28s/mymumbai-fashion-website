
import type { Metadata } from "next";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import Hero from "@/components/Hero";
import CategoryTiles from "@/components/CategoryTiles";
import ContactForm from "@/components/ContactForm";
import ShopByCategories from "@/components/home/ShopByCategories";
import ProductSection, {
  type HomeProduct,
} from "@/components/home/ProductSection";
import PromoBanners from "@/components/home/PromoBanners";
import StoreStory from "@/components/home/StoreStory";
import StoreReasons from "@/components/home/StoreReasons";
import FashionGallery from "@/components/home/FashionGallery";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import {
  banners,
  categories,
  homepageContent,
  products,
  tiles,
} from "@/db/schema";
import {
  defaultHomepageSections,
  normalizeHomepageSections,
  type HomepageSection,
} from "@/lib/homepage-sections";

export const metadata: Metadata = {
  title: "MyMumbai Fashion & Designs | Ampang",
  description:
    "Explore fashion, textiles, jewellery and home collections at MyMumbai Fashion & Designs in Ampang.",
  openGraph: {
    title: "Textile wholesale | MyMumbai Fashion & Designs | Ampang",
    description:
      "My Mumbai Fashion & Designs is a Wholesale & retail showroom for Textile, Artificial Jewels, Silver, Copper, Brass items, Cash & Carry, Tailoring, Florist, Pooja Items, Herbal Product & Cosmetic product, Textile wholesale, Rayon kutis, printed kurtis",
  },
};

type CategoryRecord = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  image: string | null;
  sortOrder: number;
};

type Props = {
  searchParams?: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

function getCategoryDescription(
  category: CategoryRecord,
  allCategories: CategoryRecord[]
) {
  const childCategories = allCategories.filter(
    (item) => item.parentId === category.id
  );

  const subcategories = childCategories
    .slice(0, 2)
    .map((item) => item.name);

  if (!subcategories.length) {
    return "Browse the current collection.";
  }

  const remainingCount =
    childCategories.length - subcategories.length;

  return remainingCount > 0
    ? `${subcategories.join(" · ")} · +${remainingCount} more`
    : subcategories.join(" · ");
}

function getCategoryBranchIds(
  rootId: string,
  allCategories: CategoryRecord[]
) {
  const ids = new Set([rootId]);
  let foundNewChild = true;

  while (foundNewChild) {
    foundNewChild = false;

    for (const category of allCategories) {
      if (
        category.parentId &&
        ids.has(category.parentId) &&
        !ids.has(category.id)
      ) {
        ids.add(category.id);
        foundNewChild = true;
      }
    }
  }

  return Array.from(ids);
}

export default async function Home({ searchParams }: Props) {
  await connection();

  if (!db) {
    throw new Error(
      "Cannot load the home catalog: DATABASE_URL is not configured."
    );
  }

  const database = db;

  const query = searchParams ? await searchParams : {};
  const previewDraft = query.preview === "draft";

  if (previewDraft && !(await auth())?.user) {
    notFound();
  }

  // Fetch homepage data
  const [
    bannerRows,
    categoryRows,
    tileRows,
    homepageRows,
  ] = await Promise.all([
    database
      .select({
        title: banners.title,
        subtitle: banners.subtitle,
        image: banners.image,
        link: banners.link,
      })
      .from(banners)
      .where(eq(banners.isActive, true))
      .orderBy(asc(banners.sortOrder)),

    database
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        parentId: categories.parentId,
        image: categories.image,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder)),

    database
      .select({
        id: tiles.id,
        sortOrder: tiles.sortOrder,
        label: tiles.label,
        image: tiles.image,
        categoryId: categories.id,
        categorySlug: categories.slug,
        categoryName: categories.name,
      })
      .from(tiles)
      .leftJoin(categories, eq(tiles.categoryId, categories.id))
      .orderBy(asc(tiles.sortOrder)),

    database
      .select({
        draftSections: homepageContent.draftSections,
        publishedSections: homepageContent.publishedSections,
      })
      .from(homepageContent)
      .where(eq(homepageContent.id, "home"))
      .limit(1),
  ]);

  const homepageConfig = homepageRows[0];

  // Load published or draft homepage sections
  const sections = normalizeHomepageSections(
    (previewDraft
      ? homepageConfig?.draftSections
      : homepageConfig?.publishedSections) ??
      defaultHomepageSections
  );

  // Preferred homepage section order
  const preferredSectionOrder = [
    "hero",
    "categories",
    "featured-collections",
    "new-arrivals",
    "store-story",
    "why-choose",
    "contact",
  ];

  // Show only the selected sections in the required order
  const visibleSections = [...sections]
    .filter(
      (section) =>
        section.enabled &&
        preferredSectionOrder.includes(section.id)
    )
    .sort(
      (a, b) =>
        preferredSectionOrder.indexOf(a.id) -
        preferredSectionOrder.indexOf(b.id)
    );

  const [banner] = bannerRows;

  // Root categories
  const rootCategories = categoryRows.filter(
    (category) => category.parentId === null
  );

  // Prepare category cards
  const categoryCards = rootCategories.map((category) => {
    const branchIds = new Set(
      getCategoryBranchIds(category.id, categoryRows)
    );

    const childImage = categoryRows.find(
      (child) =>
        child.parentId === category.id && child.image
    )?.image;

    const image =
      childImage ??
      category.image ??
      tileRows.find(
        (tile) =>
          tile.categoryId &&
          branchIds.has(tile.categoryId) &&
          tile.image
      )?.image ??
      "/images/banner.webp";

    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      image,
      description: getCategoryDescription(
        category,
        categoryRows
      ),
    };
  });

  // Prepare featured collection tiles
  const featuredTiles = tileRows.map((tile) => {
    const relatedCategories = tile.categoryId
      ? categoryRows
          .filter(
            (category) =>
              category.parentId === tile.categoryId
          )
          .slice(0, 2)
      : [];

    const description = relatedCategories.length
      ? `Explore ${relatedCategories
          .map((category) => category.name)
          .join(" and ")} in this collection.`
      : tile.categoryName
        ? `Explore the current ${tile.categoryName} collection.`
        : "Explore this curated selection from MyMumbai.";

    return {
      ...tile,
      description,
    };
  });

  // Product query selection
  const productSelection = {
    id: products.id,
    name: products.name,
    slug: products.slug,
    price: products.price,
    salePrice: products.salePrice,
    images: products.images,
    ribbon: products.ribbon,
    categoryId: categories.id,
    categoryName: categories.name,
  };

  // Fetch products for homepage sections
  async function getProducts(
    categoryIds?: string[],
    limit = 8,
    options: {
      featured?: boolean;
      productIds?: string[];
      randomize?: boolean;
    } = {}
  ): Promise<HomeProduct[]> {
    const conditions = [
      eq(products.isActive, true),
      eq(categories.isActive, true),
    ];

    if (categoryIds) {
      conditions.push(
        inArray(products.categoryId, categoryIds)
      );
    }

    if (options.featured) {
      conditions.push(eq(products.isFeatured, true));
    }

    if (options.productIds?.length) {
      conditions.push(
        inArray(products.id, options.productIds)
      );
    }

    const orderBy = options.randomize
      ? [sql`RANDOM()`]
      : [desc(products.createdAt)];

    return database
      .select(productSelection)
      .from(products)
      .innerJoin(
        categories,
        eq(products.categoryId, categories.id)
      )
      .where(and(...conditions))
      .orderBy(...orderBy)
      .limit(limit);
  }

  // Get product sections
  const productSections = visibleSections.filter(
    (section) => section.type === "products"
  );

  const productsBySection = new Map<
    string,
    HomeProduct[]
  >();

  await Promise.all(
    productSections.map(async (section) => {
      if (section.productSource === "selected") {
        const selectedIds = section.productIds ?? [];

        if (!selectedIds.length) {
          productsBySection.set(section.id, []);
          return;
        }

        const selectedProducts = await getProducts(
          undefined,
          selectedIds.length,
          { productIds: selectedIds }
        );

        const byId = new Map(
          selectedProducts.map((product) => [
            product.id,
            product,
          ])
        );

        const orderedProducts = selectedIds
          .map((id) => byId.get(id))
          .filter(
            (product): product is HomeProduct =>
              Boolean(product)
          );

        productsBySection.set(
          section.id,
          orderedProducts.slice(0, section.productLimit)
        );

        return;
      }

      if (section.productSource === "featured") {
        productsBySection.set(
          section.id,
          await getProducts(undefined, section.productLimit, {
            featured: true,
          })
        );

        return;
      }

      if (section.productSource !== "category") {
        productsBySection.set(
          section.id,
          await getProducts(undefined, section.productLimit)
        );

        return;
      }

      const targetCategory = categoryRows.find(
        (category) =>
          category.slug === section.categorySlug
      );

      if (!targetCategory) {
        productsBySection.set(section.id, []);
        return;
      }

      const categoryIds = getCategoryBranchIds(
        targetCategory.id,
        categoryRows
      );

      productsBySection.set(
        section.id,
        categoryIds.length
          ? await getProducts(
              categoryIds,
              section.productLimit
            )
          : []
      );
    })
  );

  // Fashion gallery products from across the catalog
  const galleryCategoryIds = categoryRows.map(
    (category) => category.id
  );

  const galleryCandidates = galleryCategoryIds.length
    ? await getProducts(galleryCategoryIds, 36)
    : [];

  const galleryProducts: HomeProduct[] = [];
  const galleryCategorySet = new Set<string>();

  for (const product of galleryCandidates) {
    if (
      !product.images[0] ||
      galleryCategorySet.has(product.categoryId)
    ) {
      continue;
    }

    galleryCategorySet.add(product.categoryId);
    galleryProducts.push(product);

    if (galleryProducts.length === 4) {
      break;
    }
  }

  // Prepare promotional banners
  const promotions = bannerRows.slice(1).map((promo) => ({
    eyebrow: "From MyMumbai",
    title: promo.title,
    description: promo.subtitle,
    image: promo.image,
    href: promo.link ?? "/shop",
    action: "Explore now",
  }));

  // Local business structured data
  const businessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "MyMumbai Fashion & Designs",
    address:
      "No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor",
    telephone: "012 561 0701",
  };

  // Render homepage sections
  function renderSection(section: HomepageSection) {
    switch (section.type) {
      case "hero":
        return (
          <Hero
            key={section.id}
            eyebrow={section.eyebrow}
            heading={section.title}
            description={section.description}
            buttonText={section.buttonText}
            title={banner?.title}
            subtitle={banner?.subtitle}
            image={
              section.image ??
              banner?.image ??
              categoryCards.find(
                (category) =>
                  category.slug === "women-wear"
              )?.image ??
              null
            }
            href={
              section.href ||
              banner?.link ||
              "/shop"
            }
          />
        );

      case "story":
        return (
          <StoreStory
            key={section.id}
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
            servicesHref={section.href}
            buttonText={section.buttonText}
          />
        );

      case "reasons":
        return (
          <StoreReasons
            key={section.id}
            eyebrow={section.eyebrow}
            title={section.title}
          />
        );

      case "categories":
        return (
          <ShopByCategories
            key={section.id}
            categories={categoryCards}
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
            href={section.href}
            linkText={section.buttonText}
          />
        );

      case "products":
        return (
          <ProductSection
            key={section.id}
            id={section.id}
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
            products={
              productsBySection.get(section.id) ?? []
            }
            viewAllHref={section.href}
            viewAllLabel={section.buttonText}
          />
        );

      case "collections":
        return (
          <CategoryTiles
            key={section.id}
            tiles={
              section.collectionIds?.length
                ? featuredTiles.filter((tile) =>
                    section.collectionIds?.includes(tile.id)
                  )
                : featuredTiles
            }
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
            href={section.href}
            linkText={section.buttonText}
          />
        );

      case "promotions":
        return (
          <PromoBanners
            key={section.id}
            banners={promotions.map((promo) => ({
              ...promo,
              action:
                section.buttonText || promo.action,
            }))}
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
          />
        );

      case "gallery":
        return (
          <FashionGallery
            key={section.id}
            products={galleryProducts}
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
            href={section.href}
            linkText={section.buttonText}
          />
        );

      case "contact":
        return (
          <ContactForm
            key={section.id}
            eyebrow={section.eyebrow}
            title={section.title}
            description={section.description}
          />
        );
    }
  }

  return (
    <>
      {previewDraft && (
        <div
          role="status"
          className="sticky top-0 z-50 border-b border-[var(--gold)] bg-white px-4 py-3 text-center text-sm font-semibold text-[var(--maroon)]"
        >
          Admin preview: this is the saved draft and is not visible to public visitors.
        </div>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(businessSchema),
        }}
      />

      <div className="homepage-sections">
        {visibleSections.map((section) => (
          <div
            key={section.id}
            className={`homepage-section homepage-section-${section.id}`}
          >
            {renderSection(section)}
          </div>
        ))}
      </div>
    </>
  );
}
