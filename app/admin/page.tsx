import Link from "next/link";
import { connection } from "next/server";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { banners, categories, enquiries, mediaAssets, orders, products, tiles, websitePages } from "@/db/schema";

export default async function AdminPage() {
  await connection();
  if (!db) throw new Error("Cannot load the admin dashboard: DATABASE_URL is not configured.");

  const [
    [productCount],
    [publishedProductCount],
    [categoryCount],
    [bannerCount],
    [tileCount],
    [newEnquiryCount],
    [pendingOrderCount],
    [mediaCount],
    [managedPageCount],
  ] = await Promise.all([
    db.select({ value: count() }).from(products),
    db.select({ value: count() }).from(products).where(eq(products.isActive, true)),
    db.select({ value: count() }).from(categories),
    db.select({ value: count() }).from(banners).where(eq(banners.isActive, true)),
    db.select({ value: count() }).from(tiles),
    db.select({ value: count() }).from(enquiries).where(eq(enquiries.status, "new")),
    db.select({ value: count() }).from(orders).where(eq(orders.status, "pending")),
    db.select({ value: count() }).from(mediaAssets),
    db.select({ value: count() }).from(websitePages),
  ]);

  const stats = [
    { label: "Catalog products", value: productCount.value, href: "/admin/products" },
    { label: "Published products", value: publishedProductCount.value, href: "/admin/products" },
    { label: "Categories", value: categoryCount.value, href: "/admin/categories" },
    { label: "Active banners", value: bannerCount.value, href: "/admin/banners" },
    { label: "Featured collections", value: tileCount.value, href: "/admin/tiles" },
    { label: "New enquiries", value: newEnquiryCount.value, href: "/admin" },
    { label: "Pending orders", value: pendingOrderCount.value, href: "/admin" },
    { label: "Media files", value: mediaCount.value, href: "/admin/media" },
    { label: "Managed pages", value: managedPageCount.value, href: "/admin/pages" },
  ];

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[var(--maroon)]">Store operations</p>
      <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--maroon)] sm:text-4xl">Dashboard</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-black/65">
        Review catalog and homepage content at a glance. Public links, product records and local image files remain unchanged unless you explicitly edit them.
      </p>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="rounded border border-[var(--gold)]/40 bg-white p-5 transition-shadow hover:shadow-md">
            <p className="text-sm text-black/60">{stat.label}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-[var(--maroon)]">{stat.value}</p>
          </Link>
        ))}
      </div>
      <section className="mt-7 rounded border border-[var(--gold)]/40 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.15em] text-[var(--maroon)]">Homepage workflow</p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--charcoal)]">Keep edits off the live site until ready</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/65">Arrange supported sections, save a private draft, preview it, then publish when it is ready.</p>
          </div>
          <Link href="/admin/homepage" className="inline-flex min-h-11 items-center rounded bg-[var(--maroon)] px-5 font-semibold text-white hover:bg-[var(--maroon)]/90">Manage homepage</Link>
        </div>
      </section>
    </div>
  );
}
