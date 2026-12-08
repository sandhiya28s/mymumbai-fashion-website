
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Phone, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MenuCategory } from "@/lib/getMenu";
import type { TopNavItem } from "@/lib/navigation-config";

type Props = {
  navItems: TopNavItem[];
  categories: MenuCategory[];
  open: boolean;
  onClose: () => void;
};

function isNavItemActive(item: TopNavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  return item.matchSlugs?.some((slug) => pathname === `/${slug}`) ?? false;
}

export default function MobileDrawer({ navItems, categories, open, onClose }: Props) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  const sublinksByKey = useMemo(() => {
    const bySlug = new Map<string, { id: string; name: string; slug: string; children?: MenuCategory["children"] }>();
    for (const cat of categories) {
      bySlug.set(cat.slug, cat);
      for (const child of cat.children) {
        bySlug.set(child.slug, child);
      }
    }

    const map = new Map<string, { id: string; name: string; href: string }[]>();
    for (const item of navItems) {
      const direct = bySlug.get(item.key);
      if (direct?.children && direct.children.length > 0) {
        map.set(
          item.key,
          direct.children.map((c) => ({ id: c.id, name: c.name, href: `/${c.slug}` })),
        );
        continue;
      }

      const matched: { id: string; name: string; href: string }[] = [];
      const seen = new Set<string>();
      for (const slug of item.matchSlugs ?? []) {
        if (slug === item.key) continue;
        const cat = bySlug.get(slug);
        if (cat && !seen.has(cat.slug)) {
          seen.add(cat.slug);
          matched.push({ id: cat.id, name: cat.name, href: `/${cat.slug}` });
        }
      }
      map.set(item.key, matched);
    }
    return map;
  }, [categories, navItems]);

  function toggleCategory(key: string) {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    drawerRef.current
      ?.querySelector<HTMLButtonElement>(".mobile-drawer-close")
      ?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = Array.from(
        drawerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.getClientRects().length > 0);

      if (!focusable.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      restoreFocusRef.current?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="mobile-drawer-backdrop fixed inset-0 z-[70] lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <button
            type="button"
            aria-label="Close navigation"
            onClick={onClose}
            className="mobile-drawer-scrim absolute inset-0 h-full w-full"
          />

          <motion.aside
            ref={drawerRef}
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mobile-drawer-panel absolute right-0 top-0 flex h-full w-[min(92vw,400px)] max-w-full flex-col overflow-x-hidden"
          >
            <div className="mobile-drawer-header flex min-h-[78px] items-center justify-between px-5">
              <Link
                href="/"
                onClick={onClose}
                aria-label="MyMumbai Fashion & Designs Home"
                className="mobile-drawer-brand"
              >
                <Image
                  src="/logo.png"
                  alt="MyMumbai Fashion & Designs"
                  width={148}
                  height={62}
                  priority
                />
                <span>Where Fashion Makes A Difference</span>
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="mobile-drawer-close grid min-h-11 min-w-11 place-items-center"
                aria-label="Close navigation"
              >
                <X size={21} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Mobile menu"
              className="mobile-drawer-links min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-2"
            >
              {navItems.map((item) => {
                const isActive = isNavItemActive(item, pathname);
                const sublinks = sublinksByKey.get(item.key) ?? [];
                const hasSublinks = sublinks.length > 0;
                const isExpanded = Boolean(expandedKeys[item.key]);

                return (
                  <div key={item.key} className="mobile-nav-category">
                    <div className="flex items-center justify-between gap-1">
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className="mobile-nav-link flex min-h-12 flex-1 items-center px-1"
                        data-active={isActive || undefined}
                        aria-current={
                          pathname === item.href ? "page" : undefined
                        }
                      >
                        <span>{item.label}</span>
                      </Link>
                      {hasSublinks && (
                        <button
                          type="button"
                          onClick={() => toggleCategory(item.key)}
                          aria-expanded={isExpanded}
                          aria-label={`Toggle ${item.label} subcategories`}
                          className="mobile-nav-accordion-trigger grid min-h-12 min-w-11 shrink-0 place-items-center rounded text-[var(--charcoal)]"
                        >
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={`transition-transform duration-200 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {hasSublinks && isExpanded && (
                      <div className="mobile-nav-accordion-body px-2 pb-2 pt-1">
                        <Link
                          href={item.href}
                          onClick={onClose}
                          className="mobile-nav-sublink mobile-nav-sublink-all flex min-h-10 items-center px-2"
                        >
                          All {item.label}
                        </Link>
                        {sublinks.map((sub) => (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            onClick={onClose}
                            className="mobile-nav-sublink flex min-h-10 items-center px-2"
                            data-active={pathname === sub.href || undefined}
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="mobile-drawer-quick-links mt-2 pt-2">
                <Link
                  href="/login"
                  onClick={onClose}
                  className="mobile-nav-link flex min-h-11 items-center px-1"
                  data-active={pathname === "/login" || undefined}
                >
                  Admin Login
                </Link>
              </div>
            </nav>

            <div className="mobile-drawer-contact shrink-0 p-5">
              <a
                href="tel:0125610701"
                className="mobile-drawer-phone flex min-h-11 items-center gap-2"
              >
                <Phone size={15} aria-hidden="true" />
                <span>012 561 0701</span>
              </a>

              <p className="mobile-drawer-address py-1.5">
                No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor
              </p>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
