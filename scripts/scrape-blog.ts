import { chromium, type Page } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BLOG_URL = "https://www.mymumbai2u.com/blog";
const BLOG_FEED_URL = "https://www.mymumbai2u.com/blog-feed.xml";
const SITE_URL = "https://www.mymumbai2u.com";

const OUTPUT_DIR = path.join(process.cwd(), "data");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "blog-scraped.json");

const CONTACT_NOISE_PATTERNS = [
  "No 9, Avenue 3",
  "Ampang Avenue",
  "68000 Ampang",
  "012 561 0701",
  "MyMumbai Fashion & Designs",
];

type ScrapedImage = {
  url: string;
  alt: string;
};

type ScrapedPost = {
  title: string;
  slug: string;
  sourceUrl: string;
  url: string;
  excerpt: string;
  content: string;
  publishedAt: string | null;
  featuredImage: string | null;
  images: ScrapedImage[];
};

type FailedPost = {
  url: string;
  httpStatus?: number | null;
  pageTitle?: string;
  hasPostTitleSelector?: boolean;
  hasArticleSelector?: boolean;
  reason: string;
  extractedTitle?: string;
};

function isContactNoise(text: string): boolean {
  const normalized = text.trim();
  if (!normalized) return false;
  const matches = CONTACT_NOISE_PATTERNS.filter((pattern) =>
    normalized.includes(pattern)
  );
  return matches.length >= 2 || normalized === "MyMumbai Fashion & Designs";
}

function isValidPostUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, SITE_URL);
    if (parsed.hostname !== new URL(SITE_URL).hostname) return false;
    const pathname = parsed.pathname.toLowerCase();
    if (pathname.includes("/blog/categories/")) return false;
    return pathname.startsWith("/post/") && pathname.length > "/post/".length;
  } catch {
    return false;
  }
}

async function discoverPostUrls(page: Page): Promise<string[]> {
  const urls = new Set<string>();

  await page.goto(BLOG_URL, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(2500);

  const anchors = await page.locator("a[href]").all();
  for (const anchor of anchors) {
    try {
      const href = await anchor.getAttribute("href");
      if (!href) continue;
      const full = new URL(href, SITE_URL).href;
      if (isValidPostUrl(full)) {
        urls.add(full);
      }
    } catch {
      // Ignore invalid anchor elements
    }
  }

  try {
    const res = await fetch(BLOG_FEED_URL, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (res.ok) {
      const xml = await res.text();
      const linkMatches = xml.matchAll(
        /<link>(https:\/\/www\.mymumbai2u\.com\/post\/[^<]+)<\/link>/gi
      );
      for (const match of linkMatches) {
        if (isValidPostUrl(match[1])) {
          urls.add(match[1].trim());
        }
      }
    }
  } catch {
    // Feed discovery is best-effort; continue with page links.
  }

  return Array.from(urls);
}

async function scrapePost(
  page: Page,
  url: string
): Promise<{ post?: ScrapedPost; failed?: FailedPost }> {
  let httpStatus: number | null = null;
  let pageTitle = "";
  let hasPostTitleSelector = false;
  let hasArticleSelector = false;

  try {
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    httpStatus = response?.status() ?? null;
    pageTitle = await page.title().catch(() => "");

    await page.waitForSelector(
      'h1[data-hook="post-title"], article[data-hook="post"]',
      { timeout: 25000 }
    );

    hasPostTitleSelector =
      (await page.locator('h1[data-hook="post-title"]').count()) > 0;
    hasArticleSelector =
      (await page.locator('article[data-hook="post"]').count()) > 0;

    console.log(
      `[scrape] ${url} | status=${httpStatus} | title="${pageTitle}" | h1=${hasPostTitleSelector} | article=${hasArticleSelector}`
    );

    // Trigger lazy-loaded images using mouse wheel
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(500);
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(500);

    // 1. Read JSON-LD in Node.js
    let ldTitle = "";
    let ldDate: string | null = null;
    let ldImage: string | null = null;
    let ldUrl: string | null = null;

    const ldTexts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();

    for (const raw of ldTexts) {
      try {
        const data = JSON.parse(raw || "{}");
        if (data["@type"] === "BlogPosting") {
          ldTitle =
            typeof data.headline === "string" ? data.headline.trim() : "";
          ldDate =
            typeof data.datePublished === "string" ? data.datePublished : null;
          ldUrl = typeof data.url === "string" ? data.url.trim() : null;
          if (data.image && typeof data.image.url === "string") {
            ldImage = data.image.url;
          }
          break;
        }
      } catch {
        // Ignore malformed JSON-LD
      }
    }

    const finalUrl = page.url();
    const canonicalUrl = await page
      .locator('link[rel="canonical"]')
      .first()
      .getAttribute("href")
      .catch(() => null);
    const ogUrl = await page
      .locator('meta[property="og:url"]')
      .first()
      .getAttribute("content")
      .catch(() => null);
    const verifiedUrl = canonicalUrl || ldUrl || ogUrl || finalUrl || url;

    // 2. Extract title via locator
    const titleLocator = page.locator('h1[data-hook="post-title"]').first();
    const domTitle = (await titleLocator.count())
      ? ((await titleLocator.textContent()) || "").trim()
      : "";
    const title = domTitle || ldTitle;

    if (!title || isContactNoise(title)) {
      return {
        failed: {
          url,
          httpStatus,
          pageTitle,
          hasPostTitleSelector,
          hasArticleSelector,
          reason:
            "Invalid or missing article title (matched global header/contact noise or empty).",
          extractedTitle: title,
        },
      };
    }

    // 3. Extract publication date via locator
    const timeLocator = page.locator('span[data-hook="time-ago"]').first();
    const domDate = (await timeLocator.count())
      ? ((await timeLocator.textContent()) || "").trim() || null
      : null;
    const publishedAt = ldDate || domDate;

    // 4. Extract article body paragraphs via locators
    const bodyContainer =
      (await page.locator('[data-hook="post-description"]').count()) > 0
        ? page.locator('[data-hook="post-description"]').first()
        : page.locator('article[data-hook="post"]').first();

    const paragraphs: string[] = [];
    if ((await bodyContainer.count()) > 0) {
      const blocks = await bodyContainer.locator("p, li, h2, h3, h4").all();
      for (const block of blocks) {
        const rawText = (await block.textContent()) || "";
        const text = rawText.replace(/\s+/g, " ").trim();
        if (
          text &&
          text !== title &&
          !isContactNoise(text) &&
          !paragraphs.includes(text)
        ) {
          paragraphs.push(text);
        }
      }
    }

    // 5. Extract article images via locators (hero + body, excluding avatar)
    const imageLocators = await page
      .locator(
        'section[data-hook="post-hero-image"] img, article[data-hook="post"] img'
      )
      .all();

    const images: ScrapedImage[] = [];
    for (const img of imageLocators) {
      try {
        const isAvatar =
          (await img.locator('xpath=ancestor::*[@data-hook="avatar-image"]').count()) > 0;
        if (isAvatar) continue;

        const src =
          (await img.getAttribute("src")) ||
          (await img.getAttribute("data-src")) ||
          "";
        const alt = ((await img.getAttribute("alt")) || "").trim();

        if (src.startsWith("http")) {
          images.push({ url: src, alt });
        }
      } catch {
        // Skip unavailable image
      }
    }

    const uniqueImages = Array.from(
      new Map(images.map((img) => [img.url, img])).values()
    ).map((img, idx) => ({
      url: img.url,
      alt:
        img.alt ||
        (idx === 0 ? title : `${title} - image ${idx + 1}`),
    }));
    const featuredImage = uniqueImages[0]?.url || ldImage || null;
    const content = paragraphs.join("\n\n");
    const excerpt = paragraphs[0] ? paragraphs[0].slice(0, 220) : "";
    const rawSlug = new URL(verifiedUrl).pathname
      .replace(/^\/post\//, "")
      .replace(/\/$/, "");
    const slug =
      title.toLowerCase() === "copper jug & tumbler"
        ? "copper-jug-tumbler"
        : rawSlug;

    return {
      post: {
        title,
        slug,
        sourceUrl: verifiedUrl,
        url: verifiedUrl,
        excerpt,
        content,
        publishedAt,
        featuredImage,
        images: uniqueImages,
      },
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Unknown scraping error";
    console.error(
      `[scrape:failed] ${url} | status=${httpStatus} | title="${pageTitle}" | h1=${hasPostTitleSelector} | article=${hasArticleSelector} | reason=${reason}`
    );
    return {
      failed: {
        url,
        httpStatus,
        pageTitle,
        hasPostTitleSelector,
        hasArticleSelector,
        reason,
      },
    };
  }
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    const postUrls = await discoverPostUrls(page);
    console.log(`Discovered ${postUrls.length} /post/ article URLs:`);
    postUrls.forEach((u) => console.log(` - ${u}`));

    const posts: ScrapedPost[] = [];
    const failed: FailedPost[] = [];

    for (const url of postUrls) {
      const result = await scrapePost(page, url);
      if (result.post) {
        posts.push(result.post);
      } else if (result.failed) {
        failed.push(result.failed);
      }
    }

    await mkdir(OUTPUT_DIR, { recursive: true });
    await writeFile(
      OUTPUT_FILE,
      JSON.stringify(
        {
          scrapedAt: new Date().toISOString(),
          source: BLOG_URL,
          totalDiscovered: postUrls.length,
          totalSaved: posts.length,
          totalFailed: failed.length,
          posts,
          failed,
        },
        null,
        2
      ),
      "utf-8"
    );

    console.log(
      `\nSaved ${posts.length} articles to ${OUTPUT_FILE} (${failed.length} failed).`
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("Scrape failed:", err);
  process.exit(1);
});
