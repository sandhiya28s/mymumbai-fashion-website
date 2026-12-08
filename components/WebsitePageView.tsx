import Image from "next/image";
import Link from "next/link";
import type { WebsitePageContent } from "@/lib/website-pages";

export default function WebsitePageView({ page }: { page: WebsitePageContent }) {
  return (
    <article className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-y-1 text-xs text-[var(--charcoal)]/70 sm:mb-5 sm:text-sm">
        <Link href="/" className="underline-offset-4 hover:underline">Home</Link>
        <span aria-hidden="true" className="px-2">/</span>
        <span aria-current="page">{page.title}</span>
      </nav>
      {page.bannerImage && (
        <div className="relative mb-8 aspect-[16/6] overflow-hidden rounded bg-[var(--ivory)]">
          <Image src={page.bannerImage} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      )}
      <header className="max-w-3xl">
        <h1 className="font-serif text-3xl font-bold text-[var(--maroon)] sm:text-4xl">{page.title}</h1>
        {page.description && <p className="mt-3 whitespace-pre-line leading-7 text-[var(--charcoal)]/80">{page.description}</p>}
      </header>
      <div className="mt-8 grid gap-5">
        {page.sections.filter((section) => section.enabled).sort((a, b) => a.sortOrder - b.sortOrder).map((section) => (
          <section key={section.id} className="rounded border border-[var(--gold)]/40 bg-white p-5 sm:p-6">
            {section.heading && <h2 className="font-serif text-2xl font-semibold text-[var(--maroon)]">{section.heading}</h2>}
            {section.body && <p className="mt-2 whitespace-pre-line leading-7 text-[var(--charcoal)]/80">{section.body}</p>}
            {section.images.length > 0 && (
              <div className={`mt-4 grid gap-3 ${section.images.length > 1 ? "grid-cols-2 md:grid-cols-3" : "grid-cols-1"}`}>
                {section.images.map((image, index) => (
                  <div key={`${image}-${index}`} className="relative aspect-[4/3] overflow-hidden rounded bg-[var(--ivory)]">
                    <Image src={image} alt={section.heading ? `${section.heading} image ${index + 1}` : ""} fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover" />
                  </div>
                ))}
              </div>
            )}
            {section.type === "cta" && section.buttonText && section.href && (
              <Link href={section.href} className="mt-4 inline-flex min-h-11 items-center rounded bg-[var(--maroon)] px-5 font-semibold text-white hover:bg-[var(--maroon)]/90">
                {section.buttonText}
              </Link>
            )}
            {section.type === "download" && section.documentUrl && (
              <a href={section.documentUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center rounded border border-[var(--maroon)] px-5 font-semibold text-[var(--maroon)]">
                {section.documentLabel || "Open document"}
              </a>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
