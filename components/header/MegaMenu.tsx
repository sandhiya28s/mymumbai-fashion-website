"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { KeyboardEvent } from "react";
import type { MenuCategory } from "@/lib/getMenu";

type Props = {
  category: MenuCategory | null;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
};

export default function MegaMenu({ category, onMouseEnter, onMouseLeave }: Props) {
  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a[href]"));
    if (!links.length) return;

    event.preventDefault();
    const currentIndex = links.indexOf(document.activeElement as HTMLAnchorElement);
    const direction = event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
    links[(currentIndex + direction + links.length) % links.length]?.focus();
  }

  return (
    <AnimatePresence>
      {category && (
        <motion.div
          key={category.id}
          id={`mega-${category.slug}`}
          role="region"
          aria-label={`${category.name} menu`}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.15 }}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          onKeyDown={moveFocus}
          className="desktop-mega-menu absolute left-1/2 top-full z-40 hidden w-screen -translate-x-1/2 lg:block"
        >
          <div className="mega-menu-inner mx-auto max-w-7xl px-6 py-6">
            <Link
              href={`/${category.slug}`}
              className="mega-menu-heading inline-flex min-h-11 items-center font-serif text-2xl font-semibold focus-visible:outline"
            >
              {category.name}
            </Link>
            <div className="mega-menu-pills mt-3 flex flex-wrap gap-2">
              {category.children.map((child) => (
                <Link
                  key={child.id}
                  href={`/${child.slug}`}
                  className="mega-menu-link inline-flex min-h-10 items-center text-sm transition-colors focus-visible:outline"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
