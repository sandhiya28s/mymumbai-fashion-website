"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

const navigation = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/media", label: "Media library" },
  { href: "/admin/pages", label: "Website pages" },
  { href: "/admin/homepage", label: "Homepage" },
  { href: "/admin/banners", label: "Banners" },
  { href: "/admin/tiles", label: "Featured collections" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/enquiries", label: "Enquiries" },
];

const labels = new Map(navigation.map((item) => [item.href, item.label]));

export default function AdminShell({
  children,
  userEmail,
  signOut,
}: {
  children: ReactNode;
  userEmail: string;
  signOut: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const crumbs = pathname.split("/").filter(Boolean);
  const title = labels.get(pathname) ?? (pathname.startsWith("/admin/categories/") ? "Category details" : "Store admin");

  return (
    <div className="mx-auto grid w-full max-w-[1600px] gap-4 px-3 py-4 sm:px-5 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-6 lg:px-7 lg:py-6">
      <header className="flex items-center justify-between rounded border border-[var(--gold)]/40 bg-white px-4 py-3 lg:hidden">
        <Link href="/admin" className="font-serif text-lg font-bold text-[var(--maroon)]">Store admin</Link>
        <button type="button" onClick={() => setMobileOpen((open) => !open)} aria-expanded={mobileOpen} aria-controls="admin-navigation" className="min-h-10 rounded border border-black/20 px-3 text-sm font-medium">
          {mobileOpen ? "Close menu" : "Menu"}
        </button>
      </header>

      <aside id="admin-navigation" className={`${mobileOpen ? "block" : "hidden"} h-fit rounded border border-[var(--gold)]/40 bg-white p-4 lg:sticky lg:top-4 lg:block lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto`}>
        <Link href="/admin" className="hidden px-3 pb-4 font-serif text-xl font-bold text-[var(--maroon)] lg:block">MyMumbai CMS</Link>
        <nav aria-label="Admin navigation" className="grid gap-1">
          {navigation.map((item) => {
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-10 items-center rounded px-3 text-sm font-medium transition-colors ${active ? "bg-[var(--maroon)] text-white" : "text-[var(--charcoal)] hover:bg-[var(--ivory)] hover:text-[var(--maroon)]"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-5 border-t border-black/10 px-3 pt-4">
          <p className="truncate text-xs text-black/60" title={userEmail}>Signed in as {userEmail}</p>
          <div className="mt-3">{signOut}</div>
          <Link href="/" className="mt-3 inline-flex min-h-9 items-center text-xs text-black/60 underline underline-offset-4">View storefront</Link>
        </div>
      </aside>

      <main className="min-w-0">
        <header className="mb-5 hidden min-h-16 items-center justify-between gap-4 rounded border border-[var(--gold)]/40 bg-white px-5 lg:flex">
          <div>
            <p className="text-xs text-black/55">{crumbs.map((crumb) => crumb === "admin" ? "Admin" : labels.get(`/admin/${crumb}`) ?? crumb).join(" / ")}</p>
            <h2 className="font-serif text-xl font-bold text-[var(--maroon)]">{title}</h2>
          </div>
          <p className="text-sm text-black/60">Catalog and content management</p>
        </header>
        <div className="mb-4 lg:hidden">
          <p className="text-xs text-black/55">Admin / {title}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
