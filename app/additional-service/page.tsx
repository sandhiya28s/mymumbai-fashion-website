import type { Metadata } from "next";
import Link from "next/link";
import WebsitePageView from "@/components/WebsitePageView";
import { getWebsitePageContent } from "@/lib/website-page-data";

export const metadata: Metadata = {
  title: "Additional Services | MyMumbai Fashion & Designs",
  description: "Ask MyMumbai Fashion & Designs about wholesale, tailoring, florist, pooja and showroom services.",
};

const services = [
  {
    title: "Wholesale and retail",
    description: "Visit our showroom for Indian textiles, fashion, accessories and home essentials.",
  },
  {
    title: "Tailoring",
    description: "Explore tailoring services for sarees, blouses, kurtis and traditional outfits. Contact our showroom for details.",
  },
  {
    title: "Florist and pooja items",
    description: "Browse artificial flowers, garlands, pooja items and decorative pieces in our catalog.",
    href: "/garlands",
    link: "Browse garlands",
  },
  {
    title: "Cash and carry",
    description: "Contact our team for product availability and showroom purchases.",
    href: "/cash-carry",
    link: "View Cash & Carry",
  },
];

export default async function AdditionalServicePage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = searchParams ? await searchParams : {};
  const previewDraft = query.preview === "draft";
  const page = await getWebsitePageContent("additional-service", previewDraft);
  if (page) return <WebsitePageView page={page} />;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-y-1 text-xs text-[var(--charcoal)]/70 sm:text-sm">
        <Link href="/" className="underline-offset-4 hover:underline">Home</Link>
        <span aria-hidden="true" className="px-2">/</span>
        <span aria-current="page">Additional Service</span>
      </nav>
      <header className="mt-5 max-w-3xl">
        <h1 className="font-serif text-3xl font-bold text-[var(--maroon)] sm:text-4xl">Additional Services</h1>
        <p className="mt-3 leading-7 text-[var(--charcoal)]/80">
          MyMumbai Fashion &amp; Designs is a wholesale and retail showroom offering textiles,
          tailoring, florist, pooja and cash-and-carry services.
        </p>
      </header>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {services.map((service) => (
          <article key={service.title} className="rounded border border-[var(--gold)]/40 bg-white p-6">
            <h2 className="font-serif text-2xl font-semibold text-[var(--maroon)]">{service.title}</h2>
            <p className="mt-2 leading-6 text-[var(--charcoal)]/80">{service.description}</p>
            {service.href && service.link && (
              <Link href={service.href} className="mt-4 inline-flex min-h-11 items-center font-medium text-[var(--maroon)] underline underline-offset-4">
                {service.link}
              </Link>
            )}
          </article>
        ))}
      </div>
      <div className="mt-8 rounded bg-[var(--ivory)] p-6">
        <h2 className="font-serif text-2xl font-semibold text-[var(--maroon)]">Contact our showroom</h2>
        <p className="mt-2 text-[var(--charcoal)]">No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor</p>
        <a href="tel:0125610701" className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--maroon)]">
          012 561 0701
        </a>
      </div>
    </section>
  );
}
