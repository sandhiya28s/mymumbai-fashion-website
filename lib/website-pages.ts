export const websitePageSlugs = ["additional-service", "services", "blog", "book-online"] as const;
export type WebsitePageSlug = (typeof websitePageSlugs)[number];
export type WebsitePageSectionType = "text" | "image" | "gallery" | "cta" | "download";

export const websitePageOptions: { slug: WebsitePageSlug; label: string }[] = [
  { slug: "additional-service", label: "Additional Services" },
  { slug: "services", label: "Services" },
  { slug: "blog", label: "Blog" },
  { slug: "book-online", label: "Book Online" },
];

export type WebsitePageSection = {
  id: string;
  type: WebsitePageSectionType;
  heading: string;
  body: string;
  images: string[];
  buttonText: string;
  href: string;
  documentUrl: string;
  documentLabel: string;
  enabled: boolean;
  sortOrder: number;
};

export type WebsitePageContent = {
  title: string;
  description: string;
  bannerImage: string | null;
  sections: WebsitePageSection[];
};

const additionalServiceSections: WebsitePageSection[] = [
  {
    id: "wholesale-retail",
    type: "text",
    heading: "Wholesale and retail",
    body: "Visit our showroom for Indian textiles, fashion, accessories and home essentials.",
    images: [],
    buttonText: "",
    href: "",
    documentUrl: "",
    documentLabel: "",
    enabled: true,
    sortOrder: 0,
  },
  {
    id: "tailoring",
    type: "cta",
    heading: "Tailoring",
    body: "Explore tailoring services for sarees, blouses, kurtis and traditional outfits.",
    images: [],
    buttonText: "Book an appointment",
    href: "/book-online",
    documentUrl: "",
    documentLabel: "",
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "florist-pooja",
    type: "cta",
    heading: "Florist and pooja items",
    body: "Browse artificial flowers, garlands, pooja items and decorative pieces in our catalog.",
    images: [],
    buttonText: "Browse garlands",
    href: "/garlands",
    documentUrl: "",
    documentLabel: "",
    enabled: true,
    sortOrder: 2,
  },
  {
    id: "cash-carry",
    type: "cta",
    heading: "Cash and carry",
    body: "Contact our team for product availability and showroom purchases.",
    images: [],
    buttonText: "View Cash & Carry",
    href: "/cash-carry",
    documentUrl: "",
    documentLabel: "",
    enabled: true,
    sortOrder: 3,
  },
];

export function defaultWebsitePageContent(slug: WebsitePageSlug): WebsitePageContent {
  const label = websitePageOptions.find((page) => page.slug === slug)?.label ?? "Website page";
  if (slug === "additional-service") {
    return {
      title: "Additional Services",
      description: "MyMumbai Fashion & Designs is a wholesale and retail showroom offering textiles, tailoring, florist, pooja and cash-and-carry services.",
      bannerImage: null,
      sections: additionalServiceSections,
    };
  }
  return { title: label, description: "", bannerImage: null, sections: [] };
}
