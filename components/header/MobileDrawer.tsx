"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MenuCategory } from "@/lib/getMenu";

const fixedLinks = [
  { label: "Additional Service", href: "/additional-service" },
  { label: "Book Online", href: "/book-online" },
  { label: "Buy Now", href: "/buy-now" },
  { label: "Blog", href: "/blog" },
  { label: "Admin Login", href: "/login" },
  { label: "Shop", href: "/shop" },
  { label: "Services", href: "/services" },
];

type Props = {
  categories: MenuCategory[];
  open: boolean;
  onClose: () => void;
};

export default function MobileDrawer({ categories, open, onClose }: Props) {
  const pathname = usePathname();
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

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
    restoreFocusRef.current = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    drawerRef.current?.querySelector<HTMLButtonElement>(".mobile-drawer-close")?.focus();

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
          transition={{ duration: 0.15 }}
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
            className="mobile-drawer-panel absolute right-0 top-0 flex h-full w-[min(92vw,440px)] flex-col"
          >
            <div className="mobile-drawer-header flex min-h-[82px] items-center justify-between px-5">
              <Link
                href="/"
                onClick={onClose}
                aria-label="MyMumbai Fashion & Designs Home"
                className="mobile-drawer-brand"
              >
                <Image src="/logo.png" alt="MyMumbai Fashion & Designs" width={160} height={68} priority />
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

            <nav aria-label="Mobile menu" className="mobile-drawer-links min-h-0 flex-1 overflow-y-auto px-5">
              <Link
                href="/"
                onClick={onClose}
                className="mobile-nav-link flex min-h-11 items-center"
                data-active={pathname === "/" || undefined}
                aria-current={pathname === "/" ? "page" : undefined}
              >
                Home
              </Link>
              {categories.map((category) => {
                const isExpanded = expandedCategory === category.id;
                const isActive =
                  pathname === `/${category.slug}` ||
                  category.children.some((child) => pathname === `/${child.slug}`);
                const panelId = `mobile-category-${category.id}`;
                return (
                  <div key={category.id} className="mobile-nav-category">
                    <div className="mobile-nav-category-row flex min-h-11 items-center">
                      <Link
                        href={`/${category.slug}`}
                        onClick={onClose}
                        className="mobile-nav-link flex min-h-11 flex-1 items-center"
                        data-active={isActive || undefined}
                        aria-current={pathname === `/${category.slug}` ? "page" : undefined}
                      >
                        {category.name}
                      </Link>
                      {category.children.length > 0 && (
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={panelId}
                          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${category.name}`}
                          onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                          className="mobile-nav-expand grid min-h-11 min-w-11 place-items-center"
                        >
                          <ChevronDown
                            className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                            size={18}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          id={panelId}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden pl-3"
                        >
                          {category.children.map((child) => {
                            const isChildActive = pathname === `/${child.slug}`;
                            return (
                              <Link
                                key={child.id}
                                href={`/${child.slug}`}
                                onClick={onClose}
                                className="mobile-nav-sublink flex min-h-11 items-center"
                                data-active={isChildActive || undefined}
                                aria-current={isChildActive ? "page" : undefined}
                              >
                                {child.name}
                              </Link>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
              {fixedLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className="mobile-nav-link flex min-h-11 items-center"
                  data-active={pathname === item.href || undefined}
                  aria-current={pathname === item.href ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mobile-drawer-contact shrink-0 p-5">
              <a href="tel:0125610701" className="mobile-drawer-phone flex min-h-11 items-center">
                012 561 0701
              </a>
              <p className="mobile-drawer-address py-2">
                No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor
              </p>
              <Link
                href="/book-online"
                onClick={onClose}
                className="mobile-drawer-book mt-2 flex min-h-11 items-center justify-center"
              >
                Book Online
              </Link>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
