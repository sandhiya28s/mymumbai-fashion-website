
import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { blogPosts, blogCategories } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog | MyMumbai Fashion & Designs",
  description:
    "Explore fashion inspiration, traditional clothing, lifestyle tips and more from MyMumbai Fashion & Designs.",
};

export default async function Blog() {
  if (!db) {
    return (
      <main className="min-h-screen px-6 py-20 text-center">
        <h1 className="text-3xl font-bold">Our Blog</h1>
        <p className="mt-4 text-gray-600">
          Blog content is temporarily unavailable.
        </p>
      </main>
    );
  }

  const posts = await db
    .select({
      id: blogPosts.id,
      title: blogPosts.title,
      slug: blogPosts.slug,
      excerpt: blogPosts.excerpt,
      featuredImage: blogPosts.featuredImage,
      featuredImageAlt: blogPosts.featuredImageAlt,
      publishedAt: blogPosts.publishedAt,
      categoryName: blogCategories.name,
    })
    .from(blogPosts)
    .leftJoin(
      blogCategories,
      eq(blogPosts.categoryId, blogCategories.id)
    )
    .where(eq(blogPosts.status, "published"))
    .orderBy(desc(blogPosts.publishedAt));

  return (
    <main className="min-h-screen bg-[#faf9f6]">
      {/* Hero */}
      <section className="bg-[#172c25] px-4 py-12 text-center text-white sm:px-6 sm:py-16 md:py-28">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#d6b77a] sm:mb-4 sm:text-sm sm:tracking-[0.3em]">
          MyMumbai Journal
        </p>

        <h1 className="text-3xl font-bold sm:text-4xl md:text-6xl">
          Stories, Style & Inspiration
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-white/75 sm:mt-6 sm:text-base sm:leading-8 md:text-lg">
          Discover fashion inspiration, traditional collections,
          lifestyle ideas and stories from MyMumbai.
        </p>
      </section>

      {/* Blog posts */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-16 md:px-8">
        <div className="mb-10">
          <p className="text-sm font-semibold uppercase tracking-widest text-[#a47c42]">
            Explore our articles
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#172c25] md:text-4xl">
            Latest from our Blog
          </h2>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
            <h3 className="text-xl font-semibold text-gray-800">
              No blog posts available
            </h3>
            <p className="mt-2 text-gray-500">
              Please check back soon for our latest stories.
            </p>
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <article
                key={post.id}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <Link href={`/blog/${post.slug}`}>
                  <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                    {post.featuredImage ? (
                      <img
                        src={post.featuredImage}
                        alt={post.featuredImageAlt || post.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-400">
                        MyMumbai
                      </div>
                    )}
                  </div>

                  <div className="p-6">
                    {post.categoryName && (
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#a47c42]">
                        {post.categoryName}
                      </span>
                    )}

                    <h3 className="mt-3 text-xl font-bold leading-snug text-[#172c25] transition group-hover:text-[#a47c42]">
                      {post.title}
                    </h3>

                    <p className="mt-3 line-clamp-3 text-sm leading-7 text-gray-600">
                      {post.excerpt ||
                        "Discover more about this story from MyMumbai Fashion & Designs."}
                    </p>

                    <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                      <span className="text-sm font-semibold text-[#172c25]">
                        Read Article
                      </span>

                      <span className="text-xl text-[#a47c42] transition group-hover:translate-x-1">
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
