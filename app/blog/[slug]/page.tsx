
import Image from "next/image";
import Link from "next/link";
import { eq, and } from "drizzle-orm";
import { notFound } from "next/navigation";

import { db } from "@/db";
import { blogPosts, blogCategories } from "@/db/schema";

type BlogPageProps = {
  params: Promise<{ slug: string }>;
};

async function getBlogPost(slug: string) {
  if (!db) return null;

  const [post] = await db
    .select({
      id: blogPosts.id,
      title: blogPosts.title,
      slug: blogPosts.slug,
      excerpt: blogPosts.excerpt,
      content: blogPosts.content,
      featuredImage: blogPosts.featuredImage,
      featuredImageAlt: blogPosts.featuredImageAlt,
      additionalImages: blogPosts.additionalImages,
      publishedAt: blogPosts.publishedAt,
      categoryName: blogCategories.name,
      seoTitle: blogPosts.seoTitle,
      seoDescription: blogPosts.seoDescription,
    })
    .from(blogPosts)
    .leftJoin(
      blogCategories,
      eq(blogPosts.categoryId, blogCategories.id)
    )
    .where(
      and(
        eq(blogPosts.slug, slug),
        eq(blogPosts.status, "published")
      )
    )
    .limit(1);

  return post ?? null;
}

export async function generateMetadata({ params }: BlogPageProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    return { title: "Blog Article Not Found | MyMumbai" };
  }

  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
  };
}

export default async function BlogArticle({ params }: BlogPageProps) {
  const { slug } = await params;
  const post = await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  const formattedDate = post.publishedAt
    ? new Intl.DateTimeFormat("en-MY", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(post.publishedAt)
    : null;

  return (
    <main className="min-h-screen bg-[#faf9f6]">
      {/* Article header */}
      <section className="bg-[#172c25] px-4 py-10 text-center text-white sm:px-5 sm:py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <Link
            href="/blog"
            className="mb-6 inline-flex min-h-10 items-center gap-2 text-sm text-white/70 transition hover:text-[#d6b77a] sm:mb-8"
          >
            ← Back to Blog
          </Link>

          {post.categoryName && (
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#d6b77a] sm:mb-4 sm:tracking-[0.25em]">
              {post.categoryName}
            </p>
          )}

          <h1 className="text-2xl font-bold leading-tight sm:text-3xl md:text-5xl">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-white/75 md:text-lg">
              {post.excerpt}
            </p>
          )}

          {formattedDate && (
            <p className="mt-6 text-sm text-white/60">
              Published on {formattedDate}
            </p>
          )}
        </div>
      </section>

      {/* Article content */}
      <article className="mx-auto max-w-4xl px-5 py-12 md:py-16">
        {post.featuredImage && (
          <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-2xl bg-gray-100 shadow-lg">
            <Image
              src={post.featuredImage}
              alt={post.featuredImageAlt || post.title}
              fill
              priority
              unoptimized
              sizes="(max-width: 768px) 100vw, 896px"
              className="object-cover"
            />
          </div>
        )}

        {post.content ? (
          <div className="whitespace-pre-line text-base leading-8 text-gray-700 md:text-lg">
            {post.content}
          </div>
        ) : (
          <div className="rounded-xl bg-white p-6 text-gray-600">
            <p>
              Explore this story from MyMumbai Fashion & Designs.
              Browse the images and discover more from our collection.
            </p>
          </div>
        )}

        {/* Additional images */}
        {post.additionalImages?.length > 0 && (
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {post.additionalImages.map((image, index) => (
              <div
                key={`${image}-${index}`}
                className="relative aspect-[4/5] overflow-hidden rounded-xl bg-gray-100"
              >
                <Image
                  src={image}
                  alt={`${post.title} - image ${index + 2}`}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, 448px"
                  className="object-cover transition duration-500 hover:scale-105"
                />
              </div>
            ))}
          </div>
        )}

        <div className="mt-16 border-t border-gray-200 pt-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 rounded-full bg-[#172c25] px-7 py-3 font-semibold text-white transition hover:bg-[#a47c42]"
          >
            ← Explore More Articles
          </Link>
        </div>
      </article>
    </main>
  );
}
