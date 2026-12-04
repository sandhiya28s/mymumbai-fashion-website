import "server-only";
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { banners, categories, products } from "@/db/schema";
import { CATEGORY_GROUPS } from "@/lib/navigation-config";

export const CATEGORY_PAGE_SIZE = 24;

const FIXED_PAGE_SLUGS = new Set([
  "additional-service",
  "book-online",
  "buy-now",
  "blog",
  "login",
  "shop",
  "services",
]);

// Root fashion tabs already pinned directly in the top navbar.
const NAVBAR_PRIMARY_ROOT_SLUGS = new Set([
  "women-wear",
  "gents-wear",
  "kids-wear",
  "accessories",
  "engagement-tray",
]);

export type CategorySort = "featured" | "price-low" | "price-high" | "name";

export type ActiveCategoryRow = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  image: string | null;
  description: string;
  bannerImage: string | null;
  additionalImages: string[];
  sortOrder: number;
};

export type VisualSubcategoryTile = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  productCount: number;
  childCount: number;
};

export type CategoryLandingProduct = {
  id: string;
  name: string;
  slug: string;
  price: string | null;
  salePrice: string | null;
  images: string[];
  ribbon: string | null;
  stock: number;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
};

export type CategoryLandingBanner = {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
  link: string | null;
};

export type CategoryLandingData = {
  category: {
    id: string;
    name: string;
    slug: string;
    parentId: string | null;
    description: string;
    bannerImage: string | null;
    additionalImages: string[];
  };
  parentCategory: { id: string; name: string; slug: string } | null;
  subcategories: VisualSubcategoryTile[];
  products: CategoryLandingProduct[];
  productCount: number;
  hasMore: boolean;
  page: number;
  sort: CategorySort;
  promoBanner: CategoryLandingBanner | null;
};

export function parseCategorySort(value: string | undefined): CategorySort {
  if (value === "price-low" || value === "price-high" || value === "name") {
    return value;
  }
  return "featured";
}

export function parseCategoryPage(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function getCategoryBranchIds(
  rootId: string,
  allCategories: readonly { id: string; parentId: string | null }[],
): string[] {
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

function normalizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname === "res.cloudinary.com"
    ) {
      return trimmed;
    }
  } catch {
    return null;
  }
  return null;
}

async function loadCatalogContext() {
  await connection();
  if (!db) {
    throw new Error("Cannot load catalog categories: DATABASE_URL is not configured.");
  }

  const [activeCategories, directCountRows, productPreviewRows, activeBanners] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        parentId: categories.parentId,
        image: categories.image,
        description: categories.description,
        bannerImage: categories.bannerImage,
        additionalImages: categories.additionalImages,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .where(eq(categories.isActive, true))
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({
        categoryId: products.categoryId,
        value: count(),
      })
      .from(products)
      .where(eq(products.isActive, true))
      .groupBy(products.categoryId),
    db
      .select({
        categoryId: products.categoryId,
        firstImage: sql<string | null>`${products.images}[1]`,
      })
      .from(products)
      .where(
        and(
          eq(products.isActive, true),
          sql`coalesce(array_length(${products.images}, 1), 0) > 0`,
        ),
      )
      .orderBy(asc(products.sortOrder), desc(products.createdAt)),
    db
      .select({
        id: banners.id,
        title: banners.title,
        subtitle: banners.subtitle,
        image: banners.image,
        link: banners.link,
      })
      .from(banners)
      .where(eq(banners.isActive, true))
      .orderBy(asc(banners.sortOrder)),
  ]);

  const directCountMap = new Map<string, number>(
    directCountRows.map((row) => [row.categoryId, Number(row.value)]),
  );

  const firstProductImageMap = new Map<string, string>();
  for (const row of productPreviewRows) {
    const validImage = normalizeImageUrl(row.firstImage);
    if (validImage && !firstProductImageMap.has(row.categoryId)) {
      firstProductImageMap.set(row.categoryId, validImage);
    }
  }

  return {
    db,
    activeCategories,
    directCountMap,
    firstProductImageMap,
    activeBanners,
  };
}

function buildVisualTile(
  category: ActiveCategoryRow,
  activeCategories: readonly ActiveCategoryRow[],
  directCountMap: ReadonlyMap<string, number>,
  firstProductImageMap: ReadonlyMap<string, string>,
): VisualSubcategoryTile {
  const branchIds = getCategoryBranchIds(category.id, activeCategories);
  const childCategories = activeCategories.filter((item) => item.parentId === category.id);

  let branchProductCount = 0;
  for (const id of branchIds) {
    branchProductCount += directCountMap.get(id) ?? 0;
  }

  // Image priority:
  // 1. Category's own image
  // 2. First available active product image directly in this category
  // 3. Descendant category image or descendant product image in this branch
  // 4. Null (component renders branded placeholder)
  const categoryMap = new Map(activeCategories.map((item) => [item.id, item]));
  let resolvedImage: string | null =
    normalizeImageUrl(category.image) || firstProductImageMap.get(category.id) || null;
  if (!resolvedImage) {
    for (const branchId of branchIds) {
      if (branchId === category.id) continue;
      const descendant = categoryMap.get(branchId);
      const descImg = normalizeImageUrl(descendant?.image);
      if (descImg) {
        resolvedImage = descImg;
        break;
      }
      const descProductImg = firstProductImageMap.get(branchId);
      if (descProductImg) {
        resolvedImage = descProductImg;
        break;
      }
    }
  }

  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    image: resolvedImage,
    productCount: branchProductCount,
    childCount: childCategories.length,
  };
}

function getOrderBy(sort: CategorySort) {
  const currentPrice = sql<string>`coalesce(${products.salePrice}, ${products.price})`;
  if (sort === "price-low") return [asc(currentPrice), asc(products.sortOrder), asc(products.name)];
  if (sort === "price-high") return [desc(currentPrice), asc(products.sortOrder), asc(products.name)];
  if (sort === "name") return [asc(products.name)];
  return [asc(products.sortOrder), desc(products.createdAt)];
}

export async function getCategoryLandingBySlug(
  slug: string,
  options: { page: number; sort: CategorySort },
): Promise<CategoryLandingData | null> {
  const { db: database, activeCategories, directCountMap, firstProductImageMap, activeBanners } =
    await loadCatalogContext();

  const category = activeCategories.find((item) => item.slug === slug);
  if (!category) {
    const group = CATEGORY_GROUPS.find((g) => g.slug === slug);
    if (!group) return null;

    const categoryMap = new Map(activeCategories.map((item) => [item.id, item]));
    const matchedRoots = group.categorySlugs
      .map((s) => activeCategories.find((c) => c.slug === s))
      .filter((c): c is ActiveCategoryRow => Boolean(c));

    const subcategories = matchedRoots.map((root) =>
      buildVisualTile(root, activeCategories, directCountMap, firstProductImageMap),
    );

    const branchIdSet = new Set<string>();
    for (const root of matchedRoots) {
      for (const id of getCategoryBranchIds(root.id, activeCategories)) {
        branchIdSet.add(id);
      }
    }
    const branchCategoryIds = Array.from(branchIdSet);

    let productCount = 0;
    for (const id of branchCategoryIds) {
      productCount += directCountMap.get(id) ?? 0;
    }

    const productRows =
      productCount === 0
        ? []
        : await database
            .select({
              id: products.id,
              name: products.name,
              slug: products.slug,
              price: products.price,
              salePrice: products.salePrice,
              images: products.images,
              ribbon: products.ribbon,
              stock: products.stock,
              categoryId: products.categoryId,
            })
            .from(products)
            .where(and(inArray(products.categoryId, branchCategoryIds), eq(products.isActive, true)))
            .orderBy(...getOrderBy(options.sort))
            .limit(options.page * CATEGORY_PAGE_SIZE);

    const enrichedProducts: CategoryLandingProduct[] = productRows.map((row) => {
      const prodCategory = categoryMap.get(row.categoryId);
      const validImages = row.images
        .map((img) => normalizeImageUrl(img))
        .filter((img): img is string => img !== null);
      return {
        ...row,
        images: validImages,
        categoryName: prodCategory?.name ?? group.label,
        categorySlug: prodCategory?.slug ?? group.slug,
      };
    });

    return {
      category: {
        id: group.slug,
        name: group.label,
        slug: group.slug,
        parentId: null,
        description: group.description,
        bannerImage: null,
        additionalImages: [],
      },
      parentCategory: null,
      subcategories,
      products: enrichedProducts,
      productCount,
      hasMore: enrichedProducts.length < productCount,
      page: options.page,
      sort: options.sort,
      promoBanner: subcategories.length > 0 && activeBanners.length > 0 ? activeBanners[0] : null,
    };
  }

  const categoryMap = new Map(activeCategories.map((item) => [item.id, item]));
  const parentRow = category.parentId ? categoryMap.get(category.parentId) ?? null : null;

  const childRows = activeCategories.filter((item) => item.parentId === category.id);
  const subcategories = childRows.map((child) =>
    buildVisualTile(child, activeCategories, directCountMap, firstProductImageMap),
  );

  const branchCategoryIds = getCategoryBranchIds(category.id, activeCategories);
  let productCount = 0;
  for (const id of branchCategoryIds) {
    productCount += directCountMap.get(id) ?? 0;
  }

  const productRows =
    productCount === 0
      ? []
      : await database
          .select({
            id: products.id,
            name: products.name,
            slug: products.slug,
            price: products.price,
            salePrice: products.salePrice,
            images: products.images,
            ribbon: products.ribbon,
            stock: products.stock,
            categoryId: products.categoryId,
          })
          .from(products)
          .where(and(inArray(products.categoryId, branchCategoryIds), eq(products.isActive, true)))
          .orderBy(...getOrderBy(options.sort))
          .limit(options.page * CATEGORY_PAGE_SIZE);

  const enrichedProducts: CategoryLandingProduct[] = productRows.map((row) => {
    const prodCategory = categoryMap.get(row.categoryId);
    const validImages = row.images
      .map((img) => normalizeImageUrl(img))
      .filter((img): img is string => img !== null);
    return {
      ...row,
      images: validImages,
      categoryName: prodCategory?.name ?? category.name,
      categorySlug: prodCategory?.slug ?? category.slug,
    };
  });

  const promoBanner =
    subcategories.length > 0 && activeBanners.length > 0 ? activeBanners[0] : null;

  return {
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
      parentId: category.parentId,
      description: category.description,
      bannerImage: category.bannerImage,
      additionalImages: category.additionalImages,
    },
    parentCategory: parentRow
      ? { id: parentRow.id, name: parentRow.name, slug: parentRow.slug }
      : null,
    subcategories,
    products: enrichedProducts,
    productCount,
    hasMore: enrichedProducts.length < productCount,
    page: options.page,
    sort: options.sort,
    promoBanner,
  };
}

export async function getCollectionsLandingData(options: {
  page: number;
  sort: CategorySort;
}): Promise<CategoryLandingData> {
  const { db: database, activeCategories, directCountMap, firstProductImageMap, activeBanners } =
    await loadCatalogContext();

  const categoryMap = new Map(activeCategories.map((item) => [item.id, item]));

  // Include all active root collections outside the standalone apparel navbar tabs
  // (plus any newly created root categories from the admin panel).
  const collectionRoots = activeCategories.filter(
    (item) =>
      item.parentId === null &&
      !FIXED_PAGE_SLUGS.has(item.slug) &&
      !NAVBAR_PRIMARY_ROOT_SLUGS.has(item.slug),
  );

  const subcategories = collectionRoots.map((root) =>
    buildVisualTile(root, activeCategories, directCountMap, firstProductImageMap),
  );

  const collectionBranchIds = Array.from(
    new Set(
      collectionRoots.flatMap((root) => getCategoryBranchIds(root.id, activeCategories)),
    ),
  );

  let productCount = 0;
  for (const id of collectionBranchIds) {
    productCount += directCountMap.get(id) ?? 0;
  }

  const productRows =
    collectionBranchIds.length === 0 || productCount === 0
      ? []
      : await database
          .select({
            id: products.id,
            name: products.name,
            slug: products.slug,
            price: products.price,
            salePrice: products.salePrice,
            images: products.images,
            ribbon: products.ribbon,
            stock: products.stock,
            categoryId: products.categoryId,
          })
          .from(products)
          .where(
            and(inArray(products.categoryId, collectionBranchIds), eq(products.isActive, true)),
          )
          .orderBy(...getOrderBy(options.sort))
          .limit(options.page * CATEGORY_PAGE_SIZE);

  const enrichedProducts: CategoryLandingProduct[] = productRows.map((row) => {
    const prodCategory = categoryMap.get(row.categoryId);
    return {
      ...row,
      categoryName: prodCategory?.name ?? "Collections",
      categorySlug: prodCategory?.slug ?? "collections",
    };
  });

  return {
    category: {
      id: "collections",
      name: "Collections",
      slug: "collections",
      parentId: null,
      description:
        "Explore home decoration, garlands, metalware, organic dining, prayer essentials, cosmetics and tailoring collections from MyMumbai Fashion & Designs.",
      bannerImage: null,
      additionalImages: [],
    },
    parentCategory: null,
    subcategories,
    products: enrichedProducts,
    productCount,
    hasMore: enrichedProducts.length < productCount,
    page: options.page,
    sort: options.sort,
    promoBanner: activeBanners[0] ?? null,
  };
}

export async function getCategoryMetadataBySlug(slug: string) {
  if (!db) return null;

  const [category] = await db
    .select({
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      image: categories.image,
      bannerImage: categories.bannerImage,
    })
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.isActive, true)))
    .limit(1);

  return category ?? null;
}
