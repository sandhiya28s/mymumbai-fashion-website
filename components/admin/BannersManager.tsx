
"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ImagePlus,
  Search,
  Plus,
  Pencil,
  Eye,
  EyeOff,
  ArrowUpDown,
  ExternalLink,
  Megaphone,
} from "lucide-react";

type BannerRecord = {
  id: string;
  title: string;
  subtitle: string;
  image: string | null;
  link: string | null;
  isActive: boolean;
  sortOrder: number;
};

async function getError(response: Response) {
  const body = await response.json().catch(() => ({})) as {
    error?: string;
  };

  return body.error ?? `Request failed (${response.status}).`;
}

export default function BannersManager({
  initialBanners,
}: {
  initialBanners: BannerRecord[];
}) {
  const [banners, setBanners] = useState(
    [...initialBanners].sort((a, b) => a.sortOrder - b.sortOrder),
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "hidden">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const inputClass =
    "min-h-11 w-full rounded-lg border border-black/15 bg-white px-3 text-sm text-[var(--charcoal)] outline-none transition focus:border-[var(--maroon)] focus:ring-2 focus:ring-[var(--maroon)]/10";

  const activeCount = banners.filter((banner) => banner.isActive).length;
  const hiddenCount = banners.length - activeCount;

  const filteredBanners = useMemo(() => {
    const query = search.trim().toLowerCase();

    return banners
      .filter((banner) => {
        const matchesSearch =
          !query ||
          banner.title.toLowerCase().includes(query) ||
          banner.subtitle.toLowerCase().includes(query);

        const matchesFilter =
          filter === "all" ||
          (filter === "active" && banner.isActive) ||
          (filter === "hidden" && !banner.isActive);

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [banners, search, filter]);

  async function hideBanner(banner: BannerRecord) {
    if (
      !window.confirm(
        `Hide "${banner.title}" from the public homepage?`,
      )
    ) {
      return;
    }

    setBusyId(banner.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/banners?id=${encodeURIComponent(banner.id)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(await getError(response));
      }

      setBanners((current) =>
        current.map((item) =>
          item.id === banner.id
            ? { ...item, isActive: false }
            : item,
        ),
      );

      setNotice(
        "Banner hidden. Its record and image were preserved.",
      );
    } catch (hideError) {
      setError(
        hideError instanceof Error
          ? hideError.message
          : "Banner could not be hidden.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <section className="overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--maroon)]">
              Storefront management
            </p>

            <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--maroon)]">
              Banner manager
            </h2>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-black/60">
              Create and manage homepage promotional banners,
              update images, control visibility and arrange display order.
            </p>
          </div>

          <Link
            href="/admin/banners/new"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--maroon)] px-5 text-sm font-bold text-white transition hover:opacity-90"
          >
            <Plus size={17} />
            Add new banner
          </Link>
        </div>

        {/* STATISTICS */}
        <div className="grid gap-3 border-t border-black/10 bg-[var(--ivory)]/50 p-4 sm:grid-cols-3">
          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Total banners</p>
            <p className="mt-1 text-xl font-bold text-[var(--maroon)]">
              {banners.length}
            </p>
          </div>

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Active banners</p>
            <p className="mt-1 text-xl font-bold text-green-700">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-black/5 bg-white p-3">
            <p className="text-xs text-black/50">Hidden banners</p>
            <p className="mt-1 text-xl font-bold text-black/60">
              {hiddenCount}
            </p>
          </div>
        </div>

        {(error || notice) && (
          <div className="space-y-2 px-5 pb-5 sm:px-6">
            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}

            {notice && (
              <p
                role="status"
                className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
              >
                {notice}
              </p>
            )}
          </div>
        )}
      </section>

      {/* BANNER LIST */}
      <section className="min-w-0 overflow-hidden rounded-2xl border border-[var(--gold)]/40 bg-white shadow-sm">
        <div className="border-b border-black/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-xl font-bold text-[var(--maroon)]">
                Homepage banners
              </h3>

              <p className="mt-1 text-xs text-black/50">
                Open a banner to edit its content.
              </p>
            </div>

            <span className="rounded-full bg-[var(--ivory)] px-3 py-1 text-xs font-bold text-[var(--maroon)]">
              {banners.length} banners
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px]">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/40"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search banners..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <select
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as typeof filter)
              }
              className={inputClass}
              aria-label="Filter banners"
            >
              <option value="all">All banners</option>
              <option value="active">Active only</option>
              <option value="hidden">Hidden only</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
          {filteredBanners.map((banner, index) => (
            <article
              key={banner.id}
              className="overflow-hidden rounded-xl border border-black/10 bg-white transition hover:border-[var(--gold)] hover:shadow-sm"
            >
              <div className="grid gap-3 p-3 sm:grid-cols-[150px_minmax(0,1fr)]">
                {/* IMAGE */}
                <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-[var(--ivory)] sm:aspect-auto sm:min-h-[115px]">
                  {banner.image ? (
                    <Image
                      src={banner.image}
                      alt={banner.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 150px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full min-h-24 items-center justify-center text-black/30">
                      <ImagePlus size={30} />
                    </div>
                  )}

                  <span className="absolute left-2 top-2 rounded-md bg-black/65 px-2 py-1 text-[10px] font-bold text-white">
                    #{index + 1}
                  </span>
                </div>

                {/* DETAILS */}
                <div className="flex min-w-0 flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--charcoal)]">
                        {banner.title || "Untitled banner"}
                      </h4>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          banner.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-black/5 text-black/50"
                        }`}
                      >
                        {banner.isActive ? "Active" : "Hidden"}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-black/55">
                      {banner.subtitle || "No supporting text"}
                    </p>

                    <p className="mt-2 flex items-center gap-1 truncate text-[11px] text-black/40">
                      <ExternalLink size={12} />
                      {banner.link || "No destination link"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-black/10 pt-2">
                    <span className="text-[11px] text-black/45">
                      <ArrowUpDown size={12} className="mr-1 inline" />
                      Order: {banner.sortOrder}
                    </span>

                    <div className="flex gap-2">
                      <Link
                        href={`/admin/banners/${encodeURIComponent(banner.id)}/edit`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--maroon)] px-3 text-xs font-semibold text-[var(--maroon)] transition hover:bg-[var(--ivory)]"
                      >
                        <Pencil size={13} />
                        Edit
                      </Link>

                      {banner.isActive && (
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => void hideBanner(banner)}
                          title="Hide banner"
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-black/10 px-3 text-xs font-semibold text-black/60 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                        >
                          {busyId === banner.id ? (
                            <EyeOff size={13} />
                          ) : (
                            <Eye size={13} />
                          )}
                          {busyId === banner.id ? "Hiding..." : "Hide"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}

          {!filteredBanners.length && (
            <div className="rounded-xl border border-dashed border-black/20 p-8 text-center lg:col-span-2">
              <Megaphone
                size={32}
                className="mx-auto text-black/25"
              />

              <p className="mt-3 text-sm font-bold text-black/60">
                No banners found
              </p>

              <p className="mt-1 text-xs text-black/40">
                Try changing your search or filter.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
