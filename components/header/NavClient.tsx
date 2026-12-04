"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ChevronDown, MapPin, Menu, Phone } from "lucide-react";
import { CartButton } from "@/components/cart/CartDrawer";
import {
  KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MenuCategory } from "@/lib/getMenu";
import type { TopNavItem } from "@/lib/navigation-config";
import MobileDrawer from "./MobileDrawer";
import ThemeToggle from "./ThemeToggle";

type Props = {
  navItems: TopNavItem[];
  categories: MenuCategory[];
};

const MOBILE_NAV_SCROLL_KEY = "mobile-category-scroll";

type SubcategoryNavigationProps = {
  category: MenuCategory;
  pathname: string;
};

function SubcategoryNavigation({
  category,
  pathname,
}: SubcategoryNavigationProps) {
  const [visibleCount, setVisibleCount] = useState(
    category.children.length + 1,
  );
  const [isOpen, setIsOpen] = useState(false);

  const navigationRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreMeasureRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const items = useMemo(
    () => [
      {
        id: category.id,
        name: `All ${category.name}`,
        href: `/${category.slug}`,
        active: !category.children.some(
          (child) => pathname === `/${child.slug}`,
        ),
      },
      ...category.children.map((child) => ({
        ...child,
        href: `/${child.slug}`,
        active: pathname === `/${child.slug}`,
      })),
    ],
    [category, pathname],
  );

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !navigationRef.current?.contains(event.target)
      ) {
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

      const availableWidth =
        navigation.clientWidth -
        Number.parseFloat(styles.paddingLeft) -
        Number.parseFloat(styles.paddingRight);

      const widths = Array.from(measure.children).map((child) =>
        child.getBoundingClientRect().width,
      );

      const gap =
        Number.parseFloat(getComputedStyle(measure).columnGap) || 0;

      const moreWidth =
        moreMeasureRef.current?.getBoundingClientRect().width ?? 92;

      const totalWidth =
        widths.reduce((total, width) => total + width, 0) +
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
    <nav
      aria-label={`${category.name} subcategories`}
      className="subcategory-navigation"
    >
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
              data-active={
                overflowItems.some((item) => item.active) || undefined
              }
              onClick={() => setIsOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowDown") return;
                event.preventDefault();
                setIsOpen(true);
                window.setTimeout(
                  () =>
                    menuRef.current
                      ?.querySelector<HTMLAnchorElement>("a[href]")
                      ?.focus(),
                  0,
                );
              }}
            >
              MORE
              <ChevronDown
                size={14}
                aria-hidden="true"
                className={`shrink-0 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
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

        <div
          ref={measureRef}
          aria-hidden="true"
          className="subcategory-measure"
        >
          {items.map((item) => (
            <span key={item.id} className="subcategory-pill">
              {item.name}
            </span>
          ))}
        </div>

        <button
          ref={moreMeasureRef}
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          className="subcategory-more-button subcategory-more-measure"
        >
          MORE
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

function isTopNavItemActive(item: TopNavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  return item.matchSlugs?.some((slug) => pathname === `/${slug}`) ?? false;
}

export default function NavClient({ navItems, categories }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      setScrolled(window.scrollY > 36);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  return (
    <NavContent
      navItems={navItems}
      categories={categories}
      pathname={pathname}
      scrolled={scrolled}
    />
  );
}

function NavContent({
  navItems,
  categories,
  pathname,
  scrolled,
}: Props & { pathname: string; scrolled: boolean }) {
  const [openDropdownKey, setOpenDropdownKey] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const mobileCategoryNavRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef(new Map<string, HTMLElement>());
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const nav = mobileCategoryNavRef.current;
    if (!nav) return;

    try {
      const savedScroll = sessionStorage.getItem(MOBILE_NAV_SCROLL_KEY);
      if (savedScroll !== null) {
        nav.scrollLeft = Number(savedScroll);
      }
    } catch {
      // Ignore storage unavailability.
    }

    const saveScrollPosition = () => {
      try {
        sessionStorage.setItem(MOBILE_NAV_SCROLL_KEY, String(nav.scrollLeft));
      } catch {
        // Ignore storage errors.
      }
    };

    nav.addEventListener("scroll", saveScrollPosition, { passive: true });
    return () => {
      saveScrollPosition();
      nav.removeEventListener("scroll", saveScrollPosition);
    };
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setOpenDropdownKey(null);
    }, 140);
  }, [cancelClose]);

  const closeDropdown = useCallback(() => {
    cancelClose();
    setOpenDropdownKey(null);
  }, [cancelClose]);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    return () => cancelClose();
  }, [cancelClose]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpenDropdownKey(null);
      }
    }

    function handleEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (openDropdownKey) {
        triggerRefs.current.get(openDropdownKey)?.focus();
      }
      setOpenDropdownKey(null);
      setMobileOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openDropdownKey]);

  const openDropdown = useCallback(
    (key: string) => {
      cancelClose();
      setOpenDropdownKey(key);
    },
    [cancelClose],
  );

  const toggleDropdown = useCallback(
    (key: string) => {
      cancelClose();
      setOpenDropdownKey((current) => (current === key ? null : key));
    },
    [cancelClose],
  );

  function handleNavKeyDown(
    _item: TopNavItem,
    index: number,
    event: KeyboardEvent<HTMLElement>,
  ) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextItem =
        navItems[(index + direction + navItems.length) % navItems.length];
      triggerRefs.current.get(nextItem.key)?.focus();
    }
  }

  // Show sibling subcategory quick strip only when inside a leaf/child category page
  // so parent landing pages stay focused on their visual subcategory grid.
  const currentChildParent =
    categories.find((category) =>
      category.children.some((child) => pathname === `/${child.slug}`),
    ) ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} className="site-header-shell relative">
        {/* Announcement bar */}
        <div className="header-announcement">
          <div className="header-announcement-inner">
            <span className="announcement-message">
              <span className="announcement-mark" aria-hidden="true" />
              Where Fashion Makes A Difference
            </span>

            <div className="announcement-details">
              <a
                href="tel:0125610701"
                className="announcement-detail-link"
              >
                <Phone size={13} aria-hidden="true" />
                <span>012 561 0701</span>
              </a>

              <span className="announcement-address">
                <MapPin size={13} aria-hidden="true" />
                <span>
                  No 9, Avenue 3, Ampang Avenue, 68000 Ampang, Selangor
                </span>
              </span>

              <Link href="/login" className="announcement-login">
                Admin Login
              </Link>
            </div>
          </div>
        </div>

        {/* Main header */}
        <div
          className="header-main-surface"
          data-scrolled={scrolled || undefined}
        >
          <div className="header-main-inner mx-auto flex items-center gap-3 px-4 lg:gap-4 lg:px-6">
            <Link
              href="/"
              onClick={closeDropdown}
              className="flex shrink-0 items-center"
              aria-label="MyMumbai Fashion & Designs Home"
            >
              <Image
                src="/logo.png"
                alt="MyMumbai Fashion & Designs"
                width={154}
                height={65}
                priority
                className="header-logo object-contain"
              />
            </Link>

            {/* Compact single-row desktop navigation with direct category links */}
            <nav
              aria-label="Main"
              className="desktop-navigation hidden min-w-0 flex-1 items-center justify-center lg:flex"
            >
              <div className="desktop-nav-row flex items-center justify-center">
                {navItems.map((item, index) => {
                  const active = isTopNavItemActive(item, pathname);
                  return (
                    <Link
                      key={item.key}
                      ref={(element) => {
                        if (element) {
                          triggerRefs.current.set(item.key, element);
                        } else {
                          triggerRefs.current.delete(item.key);
                        }
                      }}
                      href={item.href}
                      className="header-nav-link shrink-0"
                      data-active={active || undefined}
                      aria-current={pathname === item.href ? "page" : undefined}
                      onKeyDown={(event) =>
                        handleNavKeyDown(item, index, event)
                      }
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Right utility actions */}
            <div className="ml-auto flex shrink-0 items-center gap-2.5 sm:gap-3">
              <Link
                href="/book-online"
                onClick={closeDropdown}
                className="header-book-link hidden md:inline-flex"
              >
                Book Online
              </Link>

              <ThemeToggle />

              <CartButton className="group relative inline-flex h-[34px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-[var(--maroon)] bg-[#f3e4c8] px-2.5 py-1 text-xs font-semibold text-[var(--maroon)] shadow-sm transition-all duration-200 hover:border-[var(--maroon)] hover:bg-[var(--maroon)] hover:text-white hover:shadow-md" />

              <button
                type="button"
                aria-label={
                  mobileOpen ? "Close navigation" : "Open navigation"
                }
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation"
                onClick={() => setMobileOpen(true)}
                className="header-menu-toggle inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2.5 lg:hidden"
              >
                <Menu size={21} strokeWidth={1.8} aria-hidden="true" />
                <span className="hidden text-xs font-semibold uppercase tracking-wider md:inline">
                  Menu
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Tablet & Mobile direct horizontal quick-navigation */}
        <nav
          ref={mobileCategoryNavRef}
          aria-label="Browse categories"
          className="mobile-category-navigation block lg:hidden"
        >
          <div className="mobile-category-navigation-inner">
            {navItems.map((item) => {
              const active = isTopNavItemActive(item, pathname);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="header-nav-link"
                  data-active={active || undefined}
                  aria-current={pathname === item.href ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Sibling subcategory quick strip when viewing a leaf subcategory */}
        {currentChildParent && currentChildParent.children.length > 0 && (
          <SubcategoryNavigation
            category={currentChildParent}
            pathname={pathname}
          />
        )}

        {/* Mobile & Tablet compact navigation drawer */}
        <MobileDrawer
          navItems={navItems}
          open={mobileOpen}
          onClose={closeMobile}
        />
      </div>
    </MotionConfig>
  );
}
