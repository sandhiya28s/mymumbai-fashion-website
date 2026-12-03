import { neon } from "@neondatabase/serverless";
import { asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { config } from "dotenv";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import * as schema from "../db/schema";
import {
  CATEGORY_MAP,
  PRODUCT_CATEGORY_OVERRIDES,
  SOURCE_ONLY_CATEGORY_PATHS,
  UNFILTERED_CATEGORY_SOURCE_PATHS,
  normalizeCategoryNames,
} from "../data/category-map";

config({ path: ".env.local" });
config();

type ScrapedCategory = {
  parentName: string;
  childName: string | null;
  sourcePath: string;
  slug: string;
  image: string | null;
  scrapeComplete: boolean;
};

type ScrapedProduct = {
  name: string;
  slug: string;
  price: number | null;
  description: string;
  ribbon: string | null;
  sourceUrl: string;
  sourceImageUrls: string[];
  images: string[];
  detailsComplete: boolean;
  categoryParent: string;
  categoryChild: string | null;
  sortOrder: number;
};

type ScrapedData = {
  categories: ScrapedCategory[];
  products: ScrapedProduct[];
  scrapeComplete: boolean;
  assets: {
    logo: string | null;
    banner: string | null;
    tiles: { slug: string; image: string }[];
  };
};

const DATA_FILE = path.join(process.cwd(), "data", "scraped.json");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const TILE_COUNT = 13;

function categoryKey(parent: string, child: string | null): string {
  return `${parent}\u0000${child ?? ""}`;
}

async function ensureLocalImage(localPath: string, description: string): Promise<void> {
  const resolvedPath = path.resolve(PUBLIC_DIR, `.${localPath}`);
  if (!resolvedPath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
    throw new Error(`Invalid local path for ${description}: ${localPath}`);
  }
  await access(resolvedPath);
}

async function main(): Promise<void> {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in .env.local.");
  const raw = await readFile(DATA_FILE, "utf8");
  const data = JSON.parse(raw) as ScrapedData;
  data.categories = data.categories.map((category) => {
    const mapped = CATEGORY_MAP.find(([, , sourcePath]) => sourcePath === category.sourcePath);
    if (!mapped) return category;
    return { ...category, parentName: mapped[0], childName: mapped[1] };
  });
  data.products = data.products.map((product) => {
    const [categoryParent, categoryChild] = normalizeCategoryNames(product.categoryParent, product.categoryChild);
    const override = PRODUCT_CATEGORY_OVERRIDES[product.slug];
    return {
      ...product,
      categoryParent: override ? override[0] : categoryParent,
      categoryChild: override ? override[1] : categoryChild,
    };
  });
  if (!data.scrapeComplete) {
    throw new Error("The catalog scrape is incomplete. Run npm run scrape without a path and resolve its logged failures first.");
  }
  if (!data.categories?.length || !data.products?.length) {
    throw new Error("data/scraped.json must contain categories and products before importing.");
  }
  const uniqueProductSlugs = new Set(data.products.map((product) => product.slug));
  if (uniqueProductSlugs.size !== data.products.length) {
    throw new Error("data/scraped.json contains duplicate product slugs; resolve them before importing.");
  }
  const importableCategoryKeys = new Set(CATEGORY_MAP
    .filter(([, , sourcePath]) => !SOURCE_ONLY_CATEGORY_PATHS.has(sourcePath)
      && !UNFILTERED_CATEGORY_SOURCE_PATHS.has(sourcePath))
    .map(([parent, child]) => categoryKey(parent, child)));
  const unverifiedProduct = data.products.find((product) =>
    !importableCategoryKeys.has(categoryKey(product.categoryParent, product.categoryChild)),
  );
  if (unverifiedProduct) {
    throw new Error(`Product "${unverifiedProduct.slug}" has no verified category assignment.`);
  }
  if (!data.assets?.logo || !data.assets.banner || !Array.isArray(data.assets.tiles) || data.assets.tiles.length !== TILE_COUNT) {
    throw new Error(`Expected a downloaded logo, banner, and ${TILE_COUNT} home tile images in data/scraped.json.`);
  }

  const scrapedCategoryKeys = new Set(data.categories.map((category) => categoryKey(category.parentName, category.childName)));
  const missingCategories = CATEGORY_MAP.filter(([parent, child, sourcePath]) =>
    !SOURCE_ONLY_CATEGORY_PATHS.has(sourcePath) && !scrapedCategoryKeys.has(categoryKey(parent, child)),
  );
  if (missingCategories.length > 0) {
    throw new Error(`Scrape is incomplete (${missingCategories.length} category pages missing). Run npm run scrape without a path.`);
  }
  const incompleteCategory = data.categories.find((category) =>
    !SOURCE_ONLY_CATEGORY_PATHS.has(category.sourcePath) && !category.scrapeComplete,
  );
  if (incompleteCategory) {
    throw new Error(`Category "${incompleteCategory.parentName}" > "${incompleteCategory.childName ?? ""}" was not scraped successfully.`);
  }

  await ensureLocalImage(data.assets.logo, "logo");
  await ensureLocalImage(data.assets.banner, "sale banner");
  for (const tile of data.assets.tiles) await ensureLocalImage(tile.image, `tile ${tile.slug}`);
  for (const product of data.products) {
    if (!product.detailsComplete) {
      throw new Error(`Product "${product.slug}" has not been fully scraped. Run npm run scrape again.`);
    }
    if (product.images.length === 0) throw new Error(`Product "${product.slug}" has no downloaded images.`);
    if (product.images.length !== product.sourceImageUrls.length) {
      throw new Error(`Product "${product.slug}" has ${product.images.length} of ${product.sourceImageUrls.length} gallery images downloaded.`);
    }
    for (const image of product.images) await ensureLocalImage(image, `product ${product.slug}`);
  }
  for (const category of data.categories) {
    if (category.image) await ensureLocalImage(category.image, `category ${category.parentName} / ${category.childName ?? ""}`);
  }

  const db = drizzle(neon(process.env.DATABASE_URL), { schema });
  const categoryRows = await db.select({
    id: schema.categories.id,
    name: schema.categories.name,
    parentId: schema.categories.parentId,
  }).from(schema.categories);

  const categoryIds = new Map<string, string>();
  const categoryImages = new Map<string, string>();
  for (const category of data.categories) {
    if (SOURCE_ONLY_CATEGORY_PATHS.has(category.sourcePath)) continue;
    const parent = categoryRows.find((row) => row.parentId === null && row.name === category.parentName);
    if (!parent) throw new Error(`Neon category not found: "${category.parentName}". Run npm run seed first.`);
    const matched = category.childName === null
      ? parent
      : categoryRows.find((row) => row.parentId === parent.id && row.name === category.childName);
    if (!matched) {
      throw new Error(`Neon category not found: "${category.parentName}" > "${category.childName}". Run npm run seed first.`);
    }
    const key = categoryKey(category.parentName, category.childName);
    categoryIds.set(key, matched.id);
    if (category.image) categoryImages.set(key, category.image);
  }

  const tileRows = await db.select({ sortOrder: schema.tiles.sortOrder }).from(schema.tiles);
  const existingTileOrders = new Set(tileRows.map((tile) => tile.sortOrder));
  const missingTileOrders = Array.from({ length: TILE_COUNT }, (_, index) => index)
    .filter((sortOrder) => !existingTileOrders.has(sortOrder));
  if (missingTileOrders.length > 0) {
    throw new Error(`Neon is missing home tiles at sort order(s): ${missingTileOrders.join(", ")}. Run npm run seed first.`);
  }
  const [banner] = await db.select({ id: schema.banners.id })
    .from(schema.banners)
    .where(eq(schema.banners.isActive, true))
    .orderBy(asc(schema.banners.sortOrder))
    .limit(1);
  if (!banner) throw new Error("No active banner exists in Neon. Run npm run seed first.");

  let inserted = 0;
  let updated = 0;
  for (const product of data.products) {
    const categoryId = categoryIds.get(categoryKey(product.categoryParent, product.categoryChild));
    if (!categoryId) {
      throw new Error(`No imported category mapping for product "${product.slug}".`);
    }
    const existing = await db.select({ id: schema.products.id })
      .from(schema.products)
      .where(eq(schema.products.slug, product.slug))
      .limit(1);
    await db.insert(schema.products).values({
      name: product.name,
      slug: product.slug,
      categoryId,
      description: product.description,
      price: product.price === null ? null : String(product.price),
      images: product.images,
      ribbon: product.ribbon,
      sourceUrl: product.sourceUrl,
      sortOrder: product.sortOrder,
      isActive: true,
    }).onConflictDoUpdate({
      target: schema.products.slug,
      set: {
        name: product.name,
        categoryId,
        description: product.description,
        price: product.price === null ? null : String(product.price),
        images: product.images,
        ribbon: product.ribbon,
        sourceUrl: product.sourceUrl,
        sortOrder: product.sortOrder,
        isActive: true,
      },
    });
    if (existing.length > 0) updated += 1;
    else inserted += 1;
  }

  for (const [key, image] of categoryImages) {
    const categoryId = categoryIds.get(key);
    if (categoryId) {
      await db.update(schema.categories)
        .set({ image })
        .where(eq(schema.categories.id, categoryId));
    }
  }

  for (const [sortOrder, tile] of data.assets.tiles.entries()) {
    await db.update(schema.tiles)
      .set({ image: tile.image })
      .where(eq(schema.tiles.sortOrder, sortOrder));
  }

  await db.update(schema.banners)
    .set({ image: data.assets.banner })
    .where(eq(schema.banners.id, banner.id));

  console.log(`Products inserted: ${inserted}; updated: ${updated}.`);
  console.log(`Category covers updated: ${categoryImages.size}; home tiles updated: ${data.assets.tiles.length}; sale banner updated: 1.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
