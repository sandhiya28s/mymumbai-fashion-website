"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, SlidersHorizontal } from "lucide-react";
import SafeCategoryImage from "@/components/category/SafeCategoryImage";
import type { VisualSubcategoryTile } from "@/lib/category-landing";

type Props = {
  tiles: VisualSubcategoryTile[];
  filterHref?: string;
  eyebrow?: string;
  heading?: string;
  description?: string;
};

export default function SubcategoryTileGrid({
  tiles,
  filterHref = "/shop",
  eyebrow = "Shop by Category",
  heading = "Explore Subcategories",
  description,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (tiles.length === 0) return null;

  const desktopColsClass =
    tiles.length >= 5
      ? "lg:grid-cols-5"
      : tiles.length === 3
        ? "lg:grid-cols-3"
        : tiles.length <= 2
          ? "sm:grid-cols-2 lg:grid-cols-2 max-w-3xl"
          : "lg:grid-cols-4";

  return (
    <section
      aria-labelledby="subcategory-discovery-heading"
      className="category-discovery-section"
    >
      <div className="category-section-header">
        <div>
          <p className="category-section-eyebrow">{eyebrow}</p>
          <h2
            id="subcategory-discovery-heading"
            className="category-section-title font-serif"
          >
            {heading}
          </h2>
          <span className="category-section-underline" aria-hidden="true" />
          {description && (
            <p className="category-section-subtitle">{description}</p>
          )}
        </div>

        {/* Filter by Category dropdown (lists this page's categories) */}
        <div className="category-filter-wrap" ref={wrapRef}>
          <button
            type="button"
            className="category-filter-btn"
            aria-haspopup="true"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            <span>Filter by Category</span>
            <ChevronDown
              size={15}
              aria-hidden="true"
              className={open ? "category-filter-chevron is-open" : "category-filter-chevron"}
            />
          </button>

          {open && (
            <div className="category-filter-panel" role="menu">
              <p className="category-filter-panel-title">
                {tiles.length} categories
              </p>
              <ul className="category-filter-list">
                {tiles.map((tile) => (
                  <li key={tile.id}>
                    <Link
                      href={`/${tile.slug}`}
                      className="category-filter-item"
                      role="menuitem"
                      onClick={() => setOpen(false)}
                    >
                      {tile.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={filterHref}
                className="category-filter-viewall"
                onClick={() => setOpen(false)}
              >
                View all products in shop
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>

      <div
        className={`category-tile-grid grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${desktopColsClass}`}
      >
        {tiles.map((tile, index) => (
          <Link
            key={tile.id}
            href={`/${tile.slug}`}
            className="category-visual-tile group"
          >
            <div className="category-visual-tile-media">
              <SafeCategoryImage
                src={tile.image}
                alt={tile.name}
                priority={index < 5}
                sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, 20vw"
                className="object-cover transition-transform duration-500 group-hover:scale-110"
                placeholderLabel="MyMumbai"
              />
            </div>

            <div className="category-visual-tile-body">
              <h3 className="category-visual-tile-name">{tile.name}</h3>
              <span className="category-visual-tile-arrow" aria-hidden="true">
                <ArrowRight size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}