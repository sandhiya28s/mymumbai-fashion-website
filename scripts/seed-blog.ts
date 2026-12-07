
import dotenv from "dotenv";
import path from "node:path";
import { readFile } from "node:fs/promises";

// Load environment variables before importing the database.
dotenv.config({
  path: path.resolve(process.cwd(), ".env.local"),
});

type ScrapedImage = {
  url: string;
  alt: string;
};

type ScrapedPost = {
  title: string;
  slug: string;
  sourceUrl?: string;
  url: string;
  excerpt: string;
  content: string;
  publishedAt: string;
  featuredImage: string;
  images: ScrapedImage[];
};

type ScrapedBlogFile = {
  totalDiscovered: number;
  totalSaved: number;
  totalFailed: number;
  posts: ScrapedPost[];
};

async function seedBlog() {
  // Import database modules after loading .env.local.
  const { db } = await import("../db");
  const { blogPosts } = await import("../db/schema");

  if (!db) {
    throw new Error(
      "DATABASE_URL is missing. Check your .env.local file."
    );
  }

  const filePath = path.join(
    process.cwd(),
    "data",
    "blog-scraped.json"
  );

  const raw = await readFile(filePath, "utf-8");
  const data = JSON.parse(raw) as ScrapedBlogFile;

  if (!Array.isArray(data.posts) || data.posts.length === 0) {
    throw new Error(
      "No blog posts found in data/blog-scraped.json"
    );
  }

  if (data.totalFailed > 0) {
    throw new Error(
      `Scraping contains ${data.totalFailed} failed posts. Import cancelled.`
    );
  }

  console.log(`Found ${data.posts.length} blog posts.`);
  console.log("Starting blog import...");

  let imported = 0;

  for (const post of data.posts) {
    if (!post.title || !post.slug || !post.publishedAt) {
      console.warn(
        `Skipping invalid post: ${post.title || "Untitled"}`
      );
      continue;
    }

    const publishedAt = new Date(post.publishedAt);

    if (Number.isNaN(publishedAt.getTime())) {
      console.warn(
        `Skipping invalid publication date: ${post.title}`
      );
      continue;
    }

    const images = Array.isArray(post.images)
      ? post.images
      : [];

    const featuredImage =
      post.featuredImage || images[0]?.url || null;

    const featuredImageAlt =
      images.find(
        (image) => image.url === featuredImage
      )?.alt || post.title;

    const additionalImages = [
      ...new Set(
        images
          .map((image) => image.url)
          .filter(
            (url): url is string =>
              Boolean(url) && url !== featuredImage
          )
      ),
    ];

    await db
      .insert(blogPosts)
      .values({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt || "",
        content: post.content || "",
        featuredImage,
        featuredImageAlt,
        additionalImages,
        categoryId: null,
        status: "published",
        isFeatured: false,
        seoTitle: post.title,
        seoDescription: post.excerpt || "",
        publishedAt,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: blogPosts.slug,
        set: {
          title: post.title,
          excerpt: post.excerpt || "",
          content: post.content || "",
          featuredImage,
          featuredImageAlt,
          additionalImages,
          status: "published",
          seoTitle: post.title,
          seoDescription: post.excerpt || "",
          publishedAt,
          updatedAt: new Date(),
        },
      });

    imported++;

    console.log(`Imported: ${post.title}`);
  }

  console.log("--------------------------------");
  console.log(`Blog import completed: ${imported} posts.`);
  console.log("Existing products were not modified.");
}

seedBlog().catch((error) => {
  console.error("Blog import failed:", error);
  process.exitCode = 1;
});
