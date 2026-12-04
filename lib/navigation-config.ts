import type { MenuCategory } from "@/lib/getMenu";

export type TopNavItem = {
  key: string;
  label: string;
  href: string;
  matchSlugs?: string[];
};

export type CategoryGroupConfig = {
  slug: string;
  label: string;
  description: string;
  categorySlugs: string[];
};

export const CATEGORY_GROUPS: readonly CategoryGroupConfig[] = [
  {
    slug: "metal-ware",
    label: "Metal Ware",
    description: "Browse Silver/Brass Item and Copper Item collections.",
    categorySlugs: ["silver-brass-item", "silver-brass", "copper-item", "copper"],
  },
  {
    slug: "home-festive",
    label: "Home & Festive",
    description: "Discover Home Deco, Garlands, and Engagement Tray collections.",
    categorySlugs: ["home-deco", "garlands", "home-deco-engagement-tray"],
  },
  {
    slug: "organic-grocery",
    label: "Organic & Grocery",
    description: "Shop Organic Item and Grocery essentials.",
    categorySlugs: ["organic-item", "grocery"],
  },
  {
    slug: "beauty-accessories",
    label: "Beauty & Accessories",
    description: "Explore Cosmetic and Accessories collections.",
    categorySlugs: ["cosmetic", "accessories"],
  },
  {
    slug: "tailoring-services",
    label: "Tailoring & Services",
    description: "Explore Tailoring and Additional Service offerings.",
    categorySlugs: ["tailoring", "additional-service"],
  },
];

export const FOOTER_NAV_LINKS: readonly { label: string; href: string }[] = [
  { label: "Women's Wear", href: "/women-wear" },
  { label: "Gents", href: "/gents-wear" },
  { label: "Kids", href: "/kids-wear" },
  { label: "Metal Ware", href: "/metal-ware" },
  { label: "Home & Festive", href: "/home-festive" },
  { label: "Organic & Grocery", href: "/organic-grocery" },
  { label: "Beauty & Accessories", href: "/beauty-accessories" },
  { label: "Tailoring & Services", href: "/tailoring-services" },
];

export function buildNavigationTree(categories: MenuCategory[]): TopNavItem[] {
  const bySlug = new Map<string, MenuCategory>();
  const flatChildSlugs = new Map<string, string[]>();

  for (const parent of categories) {
    bySlug.set(parent.slug, parent);
    flatChildSlugs.set(
      parent.slug,
      parent.children.map((c) => c.slug),
    );
  }

  function buildParentItem(slug: string, label: string): TopNavItem {
    const parent = bySlug.get(slug);
    const children = parent?.children ?? [];
    return {
      key: slug,
      label,
      href: `/${parent?.slug ?? slug}`,
      matchSlugs: [parent?.slug ?? slug, ...children.map((c) => c.slug)],
    };
  }

  function buildGroupItem(group: CategoryGroupConfig): TopNavItem {
    const dbParent = bySlug.get(group.slug);
    const matchSlugs = new Set<string>([group.slug]);

    if (dbParent) {
      for (const child of dbParent.children) {
        matchSlugs.add(child.slug);
      }
    } else {
      for (const s of group.categorySlugs) {
        matchSlugs.add(s);
        for (const childSlug of flatChildSlugs.get(s) ?? []) {
          matchSlugs.add(childSlug);
        }
      }
    }

    return {
      key: group.slug,
      label: group.label,
      href: `/${group.slug}`,
      matchSlugs: Array.from(matchSlugs),
    };
  }

  return [
    buildParentItem("women-wear", "Women's Wear"),
    buildParentItem("gents-wear", "Gents"),
    buildParentItem("kids-wear", "Kids"),
    buildGroupItem(CATEGORY_GROUPS[0]), // Metal Ware
    buildGroupItem(CATEGORY_GROUPS[1]), // Home & Festive
    buildGroupItem(CATEGORY_GROUPS[2]), // Organic & Grocery
    buildGroupItem(CATEGORY_GROUPS[3]), // Beauty & Accessories
    buildGroupItem(CATEGORY_GROUPS[4]), // Tailoring & Services
  ];
}
