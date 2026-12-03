import { chromium, type Page } from "playwright";
import sharp from "sharp";
import { access, appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  CATEGORY_MAP,
  PRODUCT_CATEGORY_OVERRIDES,
  SOURCE_ONLY_CATEGORY_PATHS,
  UNFILTERED_CATEGORY_SOURCE_PATHS,
  categorySlug,
  normalizeCategoryNames,
} from "../data/category-map";

const SITE = "https://www.mymumbai2u.com";
const PAGE_DELAY_MS = 400;
const DATA_DIR = path.join(process.cwd(), "data");
const SCRAPED_FILE = path.join(DATA_DIR, "scraped.json");
const ERROR_FILE = path.join(DATA_DIR, "scrape-errors.log");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const RIBBONS = ["New Arrival", "Latest Collection"] as const;
const TILE_SLUGS = [
  "kurtis",
  "readymade-suit",
  "silk-saree",
  "lenghas",
  "jippa",
  "gents-kurta",
  "gents-wear",
  "legging",
  "kid-s-suit",
  "kid-s-kurta",
  "choker",
  "artificial-flower",
  "engagement-tray",
] as const;

type ScrapedCategory = {
  parentName: string;
  childName: string | null;
  sourcePath: string;
  slug: string;
  productSlugs: string[];
  image: string | null;
  sourceImageUrl: string | null;
  productsFound: number;
  failures: number;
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

type ScrapedTile = { slug: string; image: string; sourceImageUrl: string };

type ScrapedData = {
  categories: ScrapedCategory[];
  products: ScrapedProduct[];
  scrapeComplete: boolean;
  assets: {
    logo: string | null;
    banner: string | null;
    tiles: ScrapedTile[];
  };
};

type ListingProduct = {
  name: string;
  slug: string;
  price: number | null;
  ribbon: string | null;
  sourceUrl: string;
  imageUrl: string | null;
};

type DownloadTask = {
  sourceUrl: string;
  destination: string;
  format: "webp" | "png";
  categoryKey?: string;
  productSlug?: string;
  imageIndex?: number;
  localPath?: string;
};

const categoryKey = (parent: string, child: string | null) => `${parent}\u0000${child ?? ""}`;

function originalWixImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url, SITE);
    if (parsed.hostname !== "static.wixstatic.com") return null;
    const filePath = parsed.pathname.split("/v1/")[0];
    return `https://static.wixstatic.com${filePath}`;
  } catch {
    return null;
  }
}

function parsePrice(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function productSlugFromUrl(url: string): string | null {
  try {
    const match = new URL(url, SITE).pathname.match(/^\/product-page\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function logIssue(message: string): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await appendFile(ERROR_FILE, `[${new Date().toISOString()}] ${message}\n`, "utf8");
}

async function loadDataset(): Promise<ScrapedData> {
  try {
    const raw = await readFile(SCRAPED_FILE, "utf8");
    const parsed = JSON.parse(raw) as ScrapedData;
    return {
      categories: (parsed.categories ?? []).map((category) => {
        const mapped = CATEGORY_MAP.find(([, , sourcePath]) => sourcePath === category.sourcePath);
        if (!mapped) return category;
        const [parentName, childName] = mapped;
        return { ...category, parentName, childName, slug: categorySlug(parentName, childName) };
      }),
      products: (parsed.products ?? []).map((product) => {
        const [parentName, childName] = normalizeCategoryNames(product.categoryParent, product.categoryChild);
        const override = PRODUCT_CATEGORY_OVERRIDES[product.slug];
        return {
          ...product,
          categoryParent: override ? override[0] : parentName,
          categoryChild: override ? override[1] : childName,
        };
      }),
      scrapeComplete: parsed.scrapeComplete ?? false,
      assets: {
        logo: parsed.assets?.logo ?? null,
        banner: parsed.assets?.banner ?? null,
        tiles: parsed.assets?.tiles ?? [],
      },
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { categories: [], products: [], scrapeComplete: false, assets: { logo: null, banner: null, tiles: [] } };
    }
    throw error;
  }
}

async function saveDataset(data: ScrapedData): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  const temporaryFile = `${SCRAPED_FILE}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temporaryFile, SCRAPED_FILE);
}

async function retry<T>(label: string, action: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await action();
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, PAGE_DELAY_MS));
    }
  }
  throw new Error(`${label} failed after 3 attempts: ${String(lastError)}`);
}

async function navigate(page: Page, url: string): Promise<void> {
  await retry(url, async () => {
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    if (!response || !response.ok()) throw new Error(`HTTP ${response?.status() ?? "no response"}`);
    await page.waitForTimeout(PAGE_DELAY_MS);
    const backToSite = page.getByRole("button", { name: /back to site/i }).first();
    if (await backToSite.count() > 0 && await backToSite.isVisible().catch(() => false)) {
      await backToSite.click();
      await page.waitForTimeout(PAGE_DELAY_MS);
    }
  });
}

async function scrollSlowly(page: Page): Promise<void> {
  let previousHeight = 0;
  let stableAtBottom = 0;
  for (let step = 0; step < 100; step += 1) {
    const position = await page.evaluate(() => {
      window.scrollBy(0, 650);
      return { height: document.body.scrollHeight, top: window.scrollY };
    });
    await page.waitForTimeout(120);
    if (position.height === previousHeight && position.top + 900 >= position.height) {
      stableAtBottom += 1;
      if (stableAtBottom >= 2) break;
    } else {
      stableAtBottom = 0;
    }
    previousHeight = position.height;
  }
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(250);
}

async function collectListingProducts(page: Page): Promise<ListingProduct[]> {
  const rows = await page.evaluate((ribbons) => {
    const found = new Map<string, {
      name: string;
      url: string;
      price: string | null;
      ribbon: string | null;
      imageUrl: string | null;
    }>();
    const anchors = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href*="/product-page/"]'));
    for (const anchor of anchors) {
      const url = anchor.href;
      if (found.has(url)) continue;
      const card = anchor.closest<HTMLElement>(
        '[data-hook="product-item"], [data-hook="product-item-container"], li, article, [role="group"]',
      ) ?? anchor.parentElement;
      if (!card) continue;

      const cardText = (card.innerText || "").replace(/\s+/g, " ").trim();
      const nameNode = Array.from(card.querySelectorAll<HTMLElement>("p, h2, h3"))
        .map((node) => (node.innerText || "").trim())
        .find((text) => text && !/^price$/i.test(text) && !/^rm\s/i.test(text));
      const name = nameNode || (anchor.innerText || "").replace(/\s+/g, " ").replace(/\s*Price\s*RM\s*[\d,.]+.*/i, "").trim();
      if (!name) continue;
      const priceMatch = cardText.match(/RM\s*([\d,]+(?:\.\d{1,2})?)/i);
      const ribbon = ribbons.find((candidate) => cardText.toLowerCase().includes(candidate.toLowerCase())) ?? null;
      const image = card.querySelector<HTMLImageElement>("img");
      found.set(url, {
        name,
        url,
        price: priceMatch?.[1] ?? null,
        ribbon,
        imageUrl: image?.currentSrc || image?.src || image?.getAttribute("data-src") || null,
      });
    }
    return Array.from(found.values());
  }, [...RIBBONS]);

  return rows.flatMap((row) => {
    const slug = productSlugFromUrl(row.url);
    if (!slug) return [];
    return [{
      name: row.name,
      slug,
      price: parsePrice(row.price),
      ribbon: row.ribbon,
      sourceUrl: new URL(row.url, SITE).href,
      imageUrl: originalWixImageUrl(row.imageUrl),
    }];
  });
}

async function collectMainImages(page: Page): Promise<string[]> {
  const urls = await page.evaluate(() => Array.from(document.querySelectorAll<HTMLImageElement>("main img"))
    .map((image) => image.currentSrc || image.src || image.getAttribute("data-src") || "")
    .filter(Boolean));
  return urls.map(originalWixImageUrl).filter((url): url is string => Boolean(url));
}

async function scrapeCategoryPage(page: Page, sourcePath: string): Promise<{
  products: ListingProduct[];
  fallbackImageUrl: string | null;
}> {
  const baseUrl = new URL(sourcePath, SITE);
  await navigate(page, baseUrl.href);
  await scrollSlowly(page);

  const products = new Map<string, ListingProduct>();
  const addVisible = async () => {
    for (const product of await collectListingProducts(page)) {
      if (!products.has(product.slug)) products.set(product.slug, product);
    }
  };
  await addVisible();

  let fallbackNeeded = true;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const loadMore = page.getByRole("button", { name: /load more/i }).last();
    if (await loadMore.count() === 0 || !(await loadMore.isVisible().catch(() => false))) break;
    const before = products.size;
    try {
      await loadMore.click({ timeout: 5000 });
      await page.waitForTimeout(PAGE_DELAY_MS);
      await scrollSlowly(page);
      await addVisible();
      if (products.size === before) {
        fallbackNeeded = true;
        break;
      }
      fallbackNeeded = false;
    } catch {
      fallbackNeeded = true;
      break;
    }
  }

  if (fallbackNeeded) {
    for (let pageNumber = 2; pageNumber <= 100; pageNumber += 1) {
      const pagedUrl = new URL(baseUrl.href);
      pagedUrl.searchParams.set("page", String(pageNumber));
      await navigate(page, pagedUrl.href);
      await scrollSlowly(page);
      const before = products.size;
      await addVisible();
      if (products.size === before) break;
    }
  }

  const images = await collectMainImages(page);
  return { products: Array.from(products.values()), fallbackImageUrl: images[0] ?? null };
}

async function scrapeProductPage(page: Page, product: ListingProduct): Promise<{
  name: string;
  price: number | null;
  description: string;
  ribbon: string | null;
  imageUrls: string[];
}> {
  await navigate(page, product.sourceUrl);
  await scrollSlowly(page);
  const result = await page.evaluate((ribbons) => {
    const main = document.querySelector<HTMLElement>("main") ?? document.body;
    const name = main.querySelector("h1")?.innerText.trim() || "";
    const text = (main.innerText || "").replace(/\u00a0/g, " ");
    const priceMatch = text.match(/RM\s*([\d,]+(?:\.\d{1,2})?)/i);
    const descriptionNode = Array.from(main.querySelectorAll<HTMLElement>(
      '[data-hook*="description"], [class*="product-description"], [class*="description"]',
    )).find((node) => (node.innerText || "").trim().length > 0);
    const ribbonText = Array.from(main.querySelectorAll<HTMLElement>(
      '[data-hook*="badge"], [data-hook*="ribbon"], [class*="badge"], [class*="ribbon"]',
    )).map((node) => node.innerText.trim()).join(" ");
    const ribbon = ribbons.find((candidate) => ribbonText.toLowerCase().includes(candidate.toLowerCase())) ?? null;
    const imageUrls = Array.from(main.querySelectorAll<HTMLImageElement>("img"))
      .map((image) => image.currentSrc || image.src || image.getAttribute("data-src") || "")
      .filter((url) => url.includes("static.wixstatic.com"));
    return {
      name,
      price: priceMatch?.[1] ?? null,
      description: descriptionNode?.innerText.trim() ?? "",
      ribbon,
      imageUrls,
    };
  }, [...RIBBONS]);

  return {
    name: result.name || product.name,
    price: parsePrice(result.price) ?? product.price,
    description: result.description,
    ribbon: result.ribbon ?? product.ribbon,
    imageUrls: Array.from(new Set(result.imageUrls.map(originalWixImageUrl).filter((url): url is string => Boolean(url)))),
  };
}

async function scrapeHomeAssets(page: Page): Promise<{
  logoUrl: string | null;
  bannerUrl: string | null;
  tileUrls: (string | null)[];
}> {
  await navigate(page, `${SITE}/`);
  await scrollSlowly(page);
  const result = await page.evaluate(() => {
    const logo = document.querySelector<HTMLImageElement>("header img");
    const images = Array.from(document.querySelectorAll<HTMLImageElement>("main img"))
      .map((image) => image.currentSrc || image.src || image.getAttribute("data-src") || "");
    return { logoUrl: logo?.currentSrc || logo?.src || null, images };
  });
  return {
    logoUrl: originalWixImageUrl(result.logoUrl),
    bannerUrl: originalWixImageUrl(result.images[0]),
    tileUrls: result.images.slice(1, 1 + TILE_SLUGS.length).map(originalWixImageUrl),
  };
}

async function downloadImage(
  page: Page,
  sourceUrl: string,
  destination: string,
  format: "webp" | "png",
): Promise<boolean> {
  if (await exists(destination)) return false;
  await mkdir(path.dirname(destination), { recursive: true });
  await retry(destination, async () => {
    const response = await page.request.get(sourceUrl, {
      timeout: 45000,
      headers: { referer: SITE },
    });
    if (!response.ok()) {
      const status = response.status();
      await response.dispose();
      throw new Error(`HTTP ${status} for ${sourceUrl}`);
    }
    const input = await response.body();
    await response.dispose();
    let image = sharp(input).rotate();
    if (format === "webp") {
      image = image.resize({ width: 1200, withoutEnlargement: true });
      await image.webp({ quality: 82 }).toFile(destination);
    } else {
      await image.png().toFile(destination);
    }
  });
  return true;
}

async function runConcurrent<T>(
  tasks: T[],
  limit: number,
  worker: (task: T, workerIndex: number) => Promise<void>,
): Promise<void> {
  let nextIndex = 0;
  const runners = Array.from({ length: Math.min(limit, tasks.length) }, async (_, workerIndex) => {
    while (nextIndex < tasks.length) {
      const task = tasks[nextIndex];
      nextIndex += 1;
      await worker(task, workerIndex);
    }
  });
  await Promise.all(runners);
}

function categoryIndex(data: ScrapedData): Map<string, ScrapedCategory> {
  return new Map(data.categories.map((category) => [categoryKey(category.parentName, category.childName), category]));
}

function productIndex(data: ScrapedData): Map<string, ScrapedProduct> {
  return new Map(data.products.map((product) => [product.slug, product]));
}

async function main(): Promise<void> {
  const requestedPath = process.argv[2]?.startsWith("/") ? process.argv[2] : process.argv[2] ? `/${process.argv[2]}` : null;
  const selectedCategories = requestedPath
    ? CATEGORY_MAP.filter((entry) => entry[2].replace(/\/+$/, "") === requestedPath.replace(/\/+$/, ""))
    : [...CATEGORY_MAP];
  if (requestedPath && selectedCategories.length === 0) {
    throw new Error(`No category-map entry matches "${requestedPath}".`);
  }

  const data = await loadDataset();
  const isFullRun = requestedPath === null;
  data.scrapeComplete = false;
  await saveDataset(data);
  const categoriesByKey = categoryIndex(data);
  const productsBySlug = productIndex(data);
  const seenProductSlugs = new Set<string>();
  const requestedKeys = new Set(selectedCategories.map(([parent, child]) => categoryKey(parent, child)));
  let assetFailures = 0;
  const stats = new Map<string, { productsFound: number; imagesSaved: number; failures: number }>();
  for (const entry of selectedCategories) {
    stats.set(categoryKey(entry[0], entry[1]), { productsFound: 0, imagesSaved: 0, failures: 0 });
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const page = await context.newPage();
    const downloadPages = await Promise.all(
      Array.from({ length: 4 }, () => context.newPage()),
    );
    const homeAssets = await scrapeHomeAssets(page);
    if (!homeAssets.logoUrl && !(await exists(path.join(PUBLIC_DIR, "logo.png")))) {
      assetFailures += 1;
      await logIssue("HOME_ASSET Could not find the logo image on the home page.");
    }
    if (!homeAssets.bannerUrl && !(await exists(path.join(PUBLIC_DIR, "images", "banner.webp")))) {
      assetFailures += 1;
      await logIssue("HOME_ASSET Could not find the sale banner image on the home page.");
    }
    const availableTileUrls = homeAssets.tileUrls.filter((url) => Boolean(url)).length;
    if (availableTileUrls !== TILE_SLUGS.length) {
      await logIssue(`HOME_ASSET Expected ${TILE_SLUGS.length} tile images, found ${availableTileUrls}.`);
    }

    const previousTiles = new Map(data.assets.tiles.map((tile) => [tile.slug, tile]));
    data.assets.logo = homeAssets.logoUrl ? "/logo.png" : data.assets.logo;
    data.assets.banner = homeAssets.bannerUrl ? "/images/banner.webp" : data.assets.banner;
    data.assets.tiles = TILE_SLUGS.flatMap((slug, index) => {
      const sourceImageUrl = homeAssets.tileUrls[index] ?? previousTiles.get(slug)?.sourceImageUrl;
      if (!sourceImageUrl) return [];
      return [{ slug, image: `/images/tiles/${slug}.webp`, sourceImageUrl }];
    });

    const logoTask: DownloadTask[] = homeAssets.logoUrl
      ? [{ sourceUrl: homeAssets.logoUrl, destination: path.join(PUBLIC_DIR, "logo.png"), format: "png" }]
      : [];
    const homeImageTasks: DownloadTask[] = [
      ...(homeAssets.bannerUrl
        ? [{ sourceUrl: homeAssets.bannerUrl, destination: path.join(PUBLIC_DIR, "images", "banner.webp"), format: "webp" as const }]
        : []),
      ...homeAssets.tileUrls.flatMap((sourceUrl, index) => sourceUrl ? [{
        sourceUrl,
        destination: path.join(PUBLIC_DIR, "images", "tiles", `${TILE_SLUGS[index]}.webp`),
        format: "webp" as const,
      }] : []),
    ];
    await runConcurrent([...logoTask, ...homeImageTasks], 4, async (task, workerIndex) => {
      try {
        await downloadImage(downloadPages[workerIndex], task.sourceUrl, task.destination, task.format);
      } catch (error) {
        assetFailures += 1;
        await logIssue(`HOME_ASSET ${task.destination}: ${String(error)}`);
      }
    });

    const listingsForRun = new Map<string, ListingProduct[]>();
    for (const [parentName, childName, sourcePath] of selectedCategories) {
      const key = categoryKey(parentName, childName);
      const categoryStats = stats.get(key)!;
      const previousCategory = categoriesByKey.get(key);
      categoriesByKey.set(key, {
        parentName,
        childName,
        sourcePath,
        slug: categorySlug(parentName, childName),
        productSlugs: previousCategory?.productSlugs ?? [],
        image: previousCategory?.image ?? null,
        sourceImageUrl: previousCategory?.sourceImageUrl ?? null,
        productsFound: previousCategory?.productsFound ?? 0,
        failures: 0,
        scrapeComplete: false,
      });
      data.categories = Array.from(categoriesByKey.values());
      await saveDataset(data);
      try {
        const listing = await scrapeCategoryPage(page, sourcePath);
        const productSlugs = listing.products.map((product) => product.slug);
        const category: ScrapedCategory = {
          parentName,
          childName,
          sourcePath,
          slug: categorySlug(parentName, childName),
          productSlugs,
          image: previousCategory?.image ?? null,
          sourceImageUrl: listing.products[0]?.imageUrl ?? listing.fallbackImageUrl,
          productsFound: productSlugs.length,
          failures: 0,
          scrapeComplete: true,
        };
        categoriesByKey.set(key, category);
        listingsForRun.set(key, listing.products);
        categoryStats.productsFound = productSlugs.length;

        for (let index = 0; index < listing.products.length; index += 1) {
          const listed = listing.products[index];
          const override = PRODUCT_CATEGORY_OVERRIDES[listed.slug];
          if (UNFILTERED_CATEGORY_SOURCE_PATHS.has(sourcePath) && !override) continue;
          if (seenProductSlugs.has(listed.slug)) {
            const firstCategory = productsBySlug.get(listed.slug);
            await logIssue(`DUPLICATE product "${listed.slug}" found in ${parentName} > ${childName ?? "(parent)"}; first category remains ${firstCategory?.categoryParent ?? parentName} > ${firstCategory?.categoryChild ?? "(parent)"}.`);
            continue;
          }
          seenProductSlugs.add(listed.slug);
          const existingProduct = productsBySlug.get(listed.slug);
          const keepExistingCategory = Boolean(
            existingProduct
              && !isFullRun
              && categoryKey(existingProduct.categoryParent, existingProduct.categoryChild) !== key
              && !override,
          );
          const assignedCategory: readonly [string, string | null] = override ?? [parentName, childName];
          if (existingProduct && !isFullRun) {
            const duplicateCategory = categoryKey(existingProduct.categoryParent, existingProduct.categoryChild);
            if (duplicateCategory !== key) {
              const oldCategoryOrder = CATEGORY_MAP.findIndex(
                ([parent, child]) => categoryKey(parent, child) === duplicateCategory,
              );
              const currentCategoryOrder = CATEGORY_MAP.findIndex(
                ([parent, child]) => categoryKey(parent, child) === key,
              );
              if (oldCategoryOrder !== -1 && oldCategoryOrder < currentCategoryOrder) {
                await logIssue(`DUPLICATE product "${listed.slug}" found in ${parentName} > ${childName ?? "(parent)"}; first category remains ${existingProduct.categoryParent} > ${existingProduct.categoryChild ?? "(parent)"}.`);
                continue;
              }
            }
          }
          productsBySlug.set(listed.slug, {
            name: listed.name,
            slug: listed.slug,
            price: listed.price,
            description: existingProduct?.description ?? "",
            ribbon: listed.ribbon,
            sourceUrl: listed.sourceUrl,
            sourceImageUrls: existingProduct?.sourceImageUrls ?? (listed.imageUrl ? [listed.imageUrl] : []),
            images: existingProduct?.images ?? [],
            detailsComplete: existingProduct?.detailsComplete ?? false,
            categoryParent: keepExistingCategory && existingProduct
              ? existingProduct.categoryParent
              : assignedCategory[0],
            categoryChild: keepExistingCategory && existingProduct
              ? existingProduct.categoryChild
              : assignedCategory[1],
            sortOrder: keepExistingCategory && existingProduct
              ? existingProduct.sortOrder
              : existingProduct?.categoryParent === assignedCategory[0]
                && existingProduct.categoryChild === assignedCategory[1]
                ? existingProduct.sortOrder
                : index,
          });
        }
        data.categories = Array.from(categoriesByKey.values());
        data.products = Array.from(productsBySlug.values());
        await saveDataset(data);
      } catch (error) {
        categoryStats.failures += 1;
        await logIssue(`CATEGORY ${sourcePath}: ${String(error)}`);
      }
      await new Promise((resolve) => setTimeout(resolve, PAGE_DELAY_MS));
    }

    const productSlugsToOpen = new Set(
      Array.from(listingsForRun.entries())
        .filter(([key]) => requestedKeys.has(key))
        .flatMap(([, products]) => products.map((product) => product.slug)),
    );
    const productKeysSeen = new Set<string>();
    const previousImageReferences = new Map<string, { sourceImageUrls: string[]; images: string[] }>();
    for (const [slug, product] of productsBySlug) {
      previousImageReferences.set(slug, {
        sourceImageUrls: [...product.sourceImageUrls],
        images: [...product.images],
      });
    }
    for (const slug of productSlugsToOpen) {
      if (productKeysSeen.has(slug)) continue;
      productKeysSeen.add(slug);
      const product = productsBySlug.get(slug);
      if (!product) continue;
      const ownerKey = categoryKey(product.categoryParent, product.categoryChild);
      try {
        const detail = await scrapeProductPage(page, {
          name: product.name,
          slug: product.slug,
          price: product.price,
          ribbon: product.ribbon,
          sourceUrl: product.sourceUrl,
          imageUrl: product.sourceImageUrls[0] ?? null,
        });
        product.name = detail.name;
        product.price = detail.price;
        product.description = detail.description;
        product.ribbon = detail.ribbon;
        if (detail.imageUrls.length > 0) {
          product.sourceImageUrls = detail.imageUrls;
          product.detailsComplete = true;
        } else {
          product.detailsComplete = false;
          const categoryStats = stats.get(ownerKey);
          if (categoryStats) categoryStats.failures += 1;
          await logIssue(`PRODUCT ${product.sourceUrl}: no gallery image URLs found on the product page.`);
        }
      } catch (error) {
        const categoryStats = stats.get(ownerKey);
        if (categoryStats) categoryStats.failures += 1;
        await logIssue(`PRODUCT ${product.sourceUrl}: ${String(error)}`);
      }
      data.products = Array.from(productsBySlug.values());
      await saveDataset(data);
      await new Promise((resolve) => setTimeout(resolve, PAGE_DELAY_MS));
    }

    const imageTasks: DownloadTask[] = [];
    for (const product of productsBySlug.values()) {
      if (!productKeysSeen.has(product.slug)) continue;
      const categoryFolder = categorySlug(product.categoryParent, product.categoryChild);
      for (let index = 0; index < product.sourceImageUrls.length; index += 1) {
        const localPath = `/images/products/${categoryFolder}/${product.slug}-${index + 1}.webp`;
        imageTasks.push({
          sourceUrl: product.sourceImageUrls[index],
          destination: path.join(PUBLIC_DIR, localPath.slice(1)),
          format: "webp",
          categoryKey: ownerKeyFor(product),
          productSlug: product.slug,
          imageIndex: index,
          localPath,
        });
      }
    }

    for (const [key, category] of categoriesByKey) {
      if (!requestedKeys.has(key)) continue;
      const firstProduct = category.productSlugs
        .map((slug) => productsBySlug.get(slug))
        .find((product) => product?.sourceImageUrls[0]);
      if (firstProduct?.sourceImageUrls[0]) category.sourceImageUrl = firstProduct.sourceImageUrls[0];
      if (!category.sourceImageUrl) continue;
      const localPath = `/images/categories/${category.slug}.webp`;
      category.image = localPath;
      imageTasks.push({
        sourceUrl: category.sourceImageUrl,
        destination: path.join(PUBLIC_DIR, localPath.slice(1)),
        format: "webp",
        categoryKey: key,
      });
    }

    const downloadedProductImages = new Map<string, Map<number, string>>();
    await runConcurrent(imageTasks, 4, async (task, workerIndex) => {
      try {
        const saved = await downloadImage(downloadPages[workerIndex], task.sourceUrl, task.destination, task.format);
        if (saved && task.categoryKey) {
          const categoryStats = stats.get(task.categoryKey);
          if (categoryStats) categoryStats.imagesSaved += 1;
        }
        if (task.productSlug && task.imageIndex !== undefined && task.localPath
          && await exists(task.destination)) {
          const productImages = downloadedProductImages.get(task.productSlug) ?? new Map<number, string>();
          productImages.set(task.imageIndex, task.localPath);
          downloadedProductImages.set(task.productSlug, productImages);
        }
      } catch (error) {
        const categoryStats = task.categoryKey ? stats.get(task.categoryKey) : undefined;
        if (categoryStats) categoryStats.failures += 1;
        await logIssue(`IMAGE ${task.sourceUrl} -> ${task.destination}: ${String(error)}`);
      }
    });

    for (const slug of productKeysSeen) {
      const product = productsBySlug.get(slug);
      if (!product) continue;
      const imageMap = downloadedProductImages.get(slug) ?? new Map<number, string>();
      const previous = previousImageReferences.get(slug);
      product.images = product.sourceImageUrls.flatMap((sourceUrl, index) => {
        const downloadedImage = imageMap.get(index);
        const existingImage = previous?.sourceImageUrls[index] === sourceUrl
          ? previous.images[index]
          : undefined;
        const image = downloadedImage ?? existingImage;
        return image ? [image] : [];
      });
    }

    for (const [parentName, childName] of selectedCategories) {
      const category = categoriesByKey.get(categoryKey(parentName, childName));
      const categoryStats = stats.get(categoryKey(parentName, childName));
      if (category && categoryStats) category.failures = categoryStats.failures;
    }
    for (const product of productsBySlug.values()) {
      const override = PRODUCT_CATEGORY_OVERRIDES[product.slug];
      if (override) {
      product.categoryParent = override[0];
      product.categoryChild = override[1];
      }
    }
    data.categories = Array.from(categoriesByKey.values());
    data.products = Array.from(productsBySlug.values());
    if (isFullRun) {
      const allPagesComplete = CATEGORY_MAP.every(([parent, child]) =>
        categoriesByKey.get(categoryKey(parent, child))?.scrapeComplete === true,
      );
      const currentProducts = Array.from(productsBySlug.values());
      const allDetailsComplete = currentProducts.every((product) =>
        product.detailsComplete
          && product.images.length > 0
          && product.images.length === product.sourceImageUrls.length,
      );
      const importableCategoryKeys = new Set(CATEGORY_MAP
        .filter(([, , sourcePath]) => !SOURCE_ONLY_CATEGORY_PATHS.has(sourcePath)
          && !UNFILTERED_CATEGORY_SOURCE_PATHS.has(sourcePath))
        .map(([parentName, childName]) => categoryKey(parentName, childName)));
      const allProductsMapped = currentProducts.every((product) =>
        importableCategoryKeys.has(categoryKey(product.categoryParent, product.categoryChild)),
      );
      if (!allProductsMapped) {
        for (const product of currentProducts) {
          if (!importableCategoryKeys.has(categoryKey(product.categoryParent, product.categoryChild))) {
            await logIssue(`UNCATEGORIZED product "${product.slug}" has no verified category assignment.`);
          }
        }
      }
      const tileFilesExist = await Promise.all(TILE_SLUGS.map((slug) =>
        exists(path.join(PUBLIC_DIR, "images", "tiles", `${slug}.webp`)),
      ));
      const allHomeAssetsExist = Boolean(data.assets.logo)
        && Boolean(data.assets.banner)
        && data.assets.tiles.length === TILE_SLUGS.length
        && await exists(path.join(PUBLIC_DIR, "logo.png"))
        && await exists(path.join(PUBLIC_DIR, "images", "banner.webp"))
        && tileFilesExist.every(Boolean);
      const allCategoryCoversExist = await Promise.all(
        Array.from(categoriesByKey.values()).map(async (category) =>
          category.productSlugs.length === 0
            || (Boolean(category.image) && await exists(path.join(PUBLIC_DIR, category.image!.slice(1)))),
        ),
      );
      const noCategoryFailures = Array.from(stats.values()).every((categoryStats) => categoryStats.failures === 0);

      data.scrapeComplete = allPagesComplete
        && allDetailsComplete
        && allProductsMapped
        && allHomeAssetsExist
        && allCategoryCoversExist.every(Boolean)
        && noCategoryFailures
        && assetFailures === 0;
      if (data.scrapeComplete) {
        data.products = currentProducts;
        data.categories = Array.from(categoriesByKey.values())
          .filter((category) => CATEGORY_MAP.some(([parent, child]) =>
            categoryKey(parent, child) === categoryKey(category.parentName, category.childName),
          ));
      }
    }
    await saveDataset(data);
    await context.close();
  } finally {
    await browser.close();
  }

  for (const entry of selectedCategories) {
    const key = categoryKey(entry[0], entry[1]);
    const categoryStats = stats.get(key)!;
    console.log(
      `${entry[2]}: products found ${categoryStats.productsFound}, images saved ${categoryStats.imagesSaved}, failures ${categoryStats.failures}`,
    );
  }
}

function ownerKeyFor(product: ScrapedProduct): string {
  return categoryKey(product.categoryParent, product.categoryChild);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
