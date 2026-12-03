"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { ChevronDown, MapPin, Menu, Phone } from "lucide-react";
import { CartButton } from "@/components/cart/CartDrawer";
import {
  KeyboardEvent,
  MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MenuCategory } from "@/lib/getMenu";
import MegaMenu from "./MegaMenu";
import MobileDrawer from "./MobileDrawer";

const fixedLinks = [
  { label: "Additional Service", href: "/additional-service" },
  { label: "Book Online", href: "/book-online" },
  { label: "Buy Now", href: "/buy-now" },
  { label: "Blog", href: "/blog" },
  { label: "Admin Login", href: "/login" },
  { label: "Shop", href: "/shop" },
  { label: "Services", href: "/services" },
];

type NavItem = {
  key: string;
  label: string;
  href: string;
  category?: MenuCategory;
};

type Props = {
  categories: MenuCategory[];
};

const navLinkClass = "header-nav-link";

type SubcategoryNavigationProps = {
  category: MenuCategory;
  pathname: string;
};

function SubcategoryNavigation({ category, pathname }: SubcategoryNavigationProps) {
  const [visibleCount, setVisibleCount] = useState(category.children.length + 1);
  const [isOpen, setIsOpen] = useState(false);
  const navigationRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreMeasureRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const items = useMemo(() => [
    {
      id: category.id,
      name: `All ${category.name}`,
      href: `/${category.slug}`,
      active: !category.children.some((child) => pathname === `/${child.slug}`),
    },
    ...category.children.map((child) => ({
      ...child,
      href: `/${child.slug}`,
      active: pathname === `/${child.slug}`,
    })),
  ], [category, pathname]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !navigationRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || !isOpen) return;
      setIsOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useLayoutEffect(() => {
    const navigation = navigationRef.current;
    const measure = measureRef.current;
    if (!navigation || !measure) return;

    const updateVisibleCount = () => {
      const styles = getComputedStyle(navigation);
      const availableWidth = navigation.clientWidth -
        Number.parseFloat(styles.paddingLeft) -
        Number.parseFloat(styles.paddingRight);
      const widths = Array.from(measure.children).map((child) =>
        child.getBoundingClientRect().width,
      );
      const gap = Number.parseFloat(getComputedStyle(measure).columnGap) || 0;
      const moreWidth = moreMeasureRef.current?.getBoundingClientRect().width ?? 92;
      const totalWidth = widths.reduce((total, width) => total + width, 0) +
        gap * Math.max(widths.length - 1, 0);

      if (totalWidth <= availableWidth) {
        setVisibleCount(items.length);
        return;
      }

      let usedWidth = 0;
      let count = 0;
      for (const width of widths) {
        const nextWidth = usedWidth + (count > 0 ? gap : 0) + width;
        if (nextWidth + gap + moreWidth > availableWidth) break;
        usedWidth = nextWidth;
        count += 1;
      }
      setVisibleCount(count);
    };

    updateVisibleCount();
    const observer = new ResizeObserver(updateVisibleCount);
    observer.observe(navigation);
    observer.observe(measure);
    void document.fonts?.ready.then(updateVisibleCount);
    return () => observer.disconnect();
  }, [items]);

  const visibleItems = items.slice(0, visibleCount);
  const overflowItems = items.slice(visibleCount);

  return (
    <nav aria-label={`${category.name} subcategories`} className="subcategory-navigation">
      <div ref={navigationRef} className="subcategory-navigation-inner">
        <div className="subcategory-visible-pills">
          {visibleItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="subcategory-pill"
              data-active={item.active || undefined}
              aria-current={item.active ? "page" : undefined}
            >
              {item.name}
            </Link>
          ))}
        </div>
        {overflowItems.length > 0 && (
          <div className="subcategory-more-container">
            <button
              ref={triggerRef}
              type="button"
              className="subcategory-more-button"
              aria-haspopup="menu"
              aria-expanded={isOpen}
              aria-controls={`subcategory-more-${category.slug}`}
              data-active={overflowItems.some((item) => item.active) || undefined}
              onClick={() => setIsOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowDown") return;
                event.preventDefault();
                setIsOpen(true);
                window.setTimeout(() => menuRef.current?.querySelector<HTMLAnchorElement>("a[href]")?.focus(), 0);
              }}
            >
              MORE...
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
              />
            </button>
            {isOpen && (
              <div
                ref={menuRef}
                id={`subcategory-more-${category.slug}`}
                className="subcategory-more-menu"
                role="menu"
              >
                {overflowItems.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="subcategory-more-link"
                    data-active={item.active || undefined}
                    aria-current={item.active ? "page" : undefined}
                    role="menuitem"
                    onClick={() => setIsOpen(false)}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
        <div ref={measureRef} aria-hidden="true" className="subcategory-measure">
          {items.map((item) => (
            <span key={item.id} className="subcategory-pill">{item.name}</span>
          ))}
        </div>
        <button ref={moreMeasureRef} aria-hidden="true" tabIndex={-1} className="subcategory-more-button subcategory-more-measure">
          MORE...<ChevronDown size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export default function NavClient({ categories }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 40);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  return <NavContent key={pathname} categories={categories} pathname={pathname} scrolled={scrolled} />;
}

function NavContent({ categories, pathname, scrolled }: Props & { pathname: string; scrolled: boolean }) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(categories.length + 1 + fixedLinks.length);
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreMeasureRef = useRef<HTMLSpanElement>(null);
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const items = useMemo<NavItem[]>(() => [
    { key: "home", label: "Home", href: "/" },
    ...categories.map((category) => ({
      key: category.id,
      label: category.name,
      href: `/${category.slug}`,
      category,
    })),
    ...fixedLinks.map((item) => ({ key: item.href, label: item.label, href: item.href })),
  ], [categories]);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => setOpenCategory(null), 120);
  }, [cancelClose]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => () => cancelClose(), [cancelClose]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpenCategory(null);
        setMoreOpen(false);
      }
    }

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (openCategory) triggerRefs.current.get(openCategory)?.focus();
      setOpenCategory(null);
      setMoreOpen(false);
      setMobileOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openCategory]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const measure = measureRef.current;
    if (!nav || !measure) return;

    const updateVisibleCount = () => {
      const availableWidth = nav.clientWidth;
      if (availableWidth === 0) {
        setVisibleCount(items.length);
        return;
      }

      const widths = Array.from(measure.children).map((child) =>
        child.getBoundingClientRect().width,
      );
      const moreWidth = moreMeasureRef.current?.getBoundingClientRect().width ?? 80;
      let usedWidth = 0;
      let count = 0;

      for (let index = 0; index < widths.length; index += 1) {
        const remainingItems = widths.length - index - 1;
        const reservedWidth = remainingItems > 0 ? moreWidth : 0;
        if (usedWidth + widths[index] + reservedWidth > availableWidth) break;
        usedWidth += widths[index];
        count += 1;
      }

      setVisibleCount(count);
    };

    updateVisibleCount();
    const observer = new ResizeObserver(updateVisibleCount);
    observer.observe(nav);
    observer.observe(measure);
    void document.fonts?.ready.then(updateVisibleCount);
    return () => observer.disconnect();
  }, [items]);

  const showMegaMenu = useCallback((slug: string) => {
    cancelClose();
    setMoreOpen(false);
    setOpenCategory(slug);
  }, [cancelClose]);

  const toggleMegaMenu = useCallback((slug: string) => {
    cancelClose();
    setOpenCategory((current) => current === slug ? null : slug);
  }, [cancelClose]);

  function isActive(item: NavItem) {
    if (pathname === item.href) return true;
    return item.category?.children.some((child) => pathname === `/${child.slug}`) ?? false;
  }

  function handleItemClick(item: NavItem, event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (item.category) toggleMegaMenu(item.category.slug);
  }

  function handleTriggerKeyDown(item: NavItem, event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowDown" || !item.category) return;
    event.preventDefault();
    showMegaMenu(item.category.slug);
    window.setTimeout(() => {
      document.getElementById(`mega-${item.category?.slug}`)?.querySelector<HTMLAnchorElement>("a[href]")?.focus();
    }, 0);
  }

  function renderItem(item: NavItem, inOverflow = false) {
    const category = item.category;
    const active = isActive(item);
    const hasChildren = Boolean(category?.children.length);

    if (category && hasChildren) {
      const expanded = openCategory === category.slug;
      return (
        <div
          key={item.key}
          className="relative shrink-0"
          onMouseEnter={() => showMegaMenu(category.slug)}
          onMouseLeave={scheduleClose}
        >
          <button
            ref={(element) => {
              if (element) triggerRefs.current.set(category.slug, element);
              else triggerRefs.current.delete(category.slug);
            }}
            type="button"
            className={navLinkClass}
            data-active={active || undefined}
            aria-haspopup="true"
            aria-expanded={expanded}
            aria-controls={`mega-${category.slug}`}
            onFocus={() => showMegaMenu(category.slug)}
            onClick={(event) => {
              handleItemClick(item, event);
              if (inOverflow) setMoreOpen(false);
            }}
            onKeyDown={(event) => handleTriggerKeyDown(item, event)}
            role={inOverflow ? "menuitem" : undefined}
          >
            {item.label}
            <ChevronDown className={`ml-1 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} size={14} aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <Link
        key={item.key}
        href={item.href}
        className={navLinkClass}
        data-active={active || undefined}
        aria-current={pathname === item.href ? "page" : undefined}
        role={inOverflow ? "menuitem" : undefined}
        onClick={() => setMoreOpen(false)}
      >
        {item.label}
      </Link>
    );
  }

  const overflowItems = items.slice(visibleCount);
  const activeCategory = categories.find((category) => category.slug === openCategory) ?? null;
  const currentCategory = categories.find((category) =>
    pathname === `/${category.slug}` ||
    category.children.some((child) => pathname === `/${child.slug}`),
  ) ?? null;
  const activeOverflow = overflowItems.some(isActive);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} className="site-header-shell relative">
        <div className="header-announcement">
          <div className="header-announcement-inner">
            <span className="announcement-message">
              <span className="announcement-mark" aria-hidden="true" />
              Where Fashion Makes A Difference
            </span>
            <div className="announcement-details">
              <a href="tel:0125610701" className="announcement-detail-link">
                <Phone size={14} aria-hidden="true" />
                <span>012 561 0701</span>
              </a>
              <span className="announcement-address">
                <MapPin size={14} aria-hidden="true" />
                <span>No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor</span>
              </span>
              <Link href="/login" className="announcement-login">Admin Login</Link>
            </div>
          </div>
        </div>

        <div className="header-main-surface" data-scrolled={scrolled || undefined}>
          <div className="header-main-inner mx-auto flex items-center gap-3 px-4 lg:px-6">
            <Link href="/" className="flex shrink-0 items-center" aria-label="MyMumbai Fashion & Designs Home">
              <Image
                src="/logo.png"
                alt="MyMumbai Fashion & Designs"
                width={160}
                height={68}
                priority
                className="header-logo object-contain"
              />
            </Link>

            <nav
              ref={navRef}
              aria-label="Main"
              className="desktop-navigation hidden min-w-0 flex-1 lg:block"
              onMouseLeave={scheduleClose}
            >
              <div className="flex min-w-0 items-center gap-0.5">
                {items.slice(0, visibleCount).map((item) => renderItem(item))}
                {overflowItems.length > 0 && (
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      className={navLinkClass}
                      data-active={moreOpen || activeOverflow || undefined}
                      aria-haspopup="menu"
                      aria-expanded={moreOpen}
                      aria-controls="header-more-menu"
                      onClick={() => {
                        setOpenCategory(null);
                        setMoreOpen((current) => !current);
                      }}
                    >
                      More...
                      <ChevronDown className={`ml-1 transition-transform ${moreOpen ? "rotate-180" : ""}`} size={14} aria-hidden="true" />
                    </button>
                    {moreOpen && (
                      <div id="header-more-menu" role="menu" className="header-overflow-menu absolute right-0 top-full z-50 mt-2 max-h-[70vh] min-w-56 overflow-y-auto">
                        {overflowItems.map((item) => renderItem(item, true))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div ref={measureRef} aria-hidden="true" className="pointer-events-none absolute -left-[10000px] top-0 flex w-max opacity-0">
                {items.map((item) => (
                  <span key={item.key} className={`${navLinkClass} shrink-0`}>
                    {item.label}
                    {item.category?.children.length ? <ChevronDown className="ml-1 shrink-0" size={14} aria-hidden="true" /> : null}
                  </span>
                ))}
              </div>
              <span ref={moreMeasureRef} aria-hidden="true" className={`${navLinkClass} pointer-events-none absolute -left-[10000px] top-0 opacity-0`}>
                More...<ChevronDown className="ml-1" size={14} aria-hidden="true" />
              </span>
            </nav>

            
<div className="ml-auto flex shrink-0 items-center gap-3">
  <Link href="/book-online" className="header-book-link hidden lg:inline-flex">
    Book Online
  </Link>

  

<CartButton className="group relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-[var(--maroon)] bg-[#f3e4c8] px-4 py-2 text-sm font-semibold text-[var(--maroon)] shadow-sm transition-all duration-200 hover:border-[var(--maroon)] hover:bg-[var(--maroon)] hover:text-white hover:shadow-md" />



  <button
    type="button"
    aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
    aria-expanded={mobileOpen}
    aria-controls="mobile-navigation"
    onClick={() => setMobileOpen(true)}
    className="header-menu-toggle grid min-h-11 min-w-11 place-items-center lg:hidden"
  >
    <Menu size={23} strokeWidth={1.8} aria-hidden="true" />
  </button>
</div>

          </div>
        </div>

        <nav aria-label="Browse categories" className="mobile-category-navigation lg:hidden">
          <div className="mobile-category-navigation-inner">
            <Link href="/" className="header-nav-link" data-active={pathname === "/" || undefined} aria-current={pathname === "/" ? "page" : undefined}>
              Home
            </Link>
            {categories.map((category) => {
              const active = pathname === `/${category.slug}` ||
                category.children.some((child) => pathname === `/${child.slug}`);
              return (
                <Link
                  key={category.id}
                  href={`/${category.slug}`}
                  className="header-nav-link"
                  data-active={active || undefined}
                  aria-current={pathname === `/${category.slug}` ? "page" : undefined}
                >
                  {category.name}
                </Link>
              );
            })}
          </div>
        </nav>

        {currentCategory && currentCategory.children.length > 0 && (
          <SubcategoryNavigation category={currentCategory} pathname={pathname} />
        )}

        <MegaMenu
          category={activeCategory}
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
        />
        <MobileDrawer categories={categories} open={mobileOpen} onClose={closeMobile} />
      </div>
    </MotionConfig>
  );
}
