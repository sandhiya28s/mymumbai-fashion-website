import { z } from "zod";
import { homepageSectionTypes } from "@/lib/homepage-sections";
import { websitePageSlugs } from "@/lib/website-pages";

const imageReference = z.string().trim().max(2048).refine((value) => {
  if (value.startsWith("/images/") && !value.includes("..") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "res.cloudinary.com";
  } catch {
    return false;
  }
}, "Use an existing /images path or a Cloudinary HTTPS image URL.");

const optionalImage = z.preprocess(
  (value) => value === "" ? null : value,
  imageReference.nullable(),
);

const internalOrHttpsLink = z.string().trim().max(2048).refine((value) => {
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "Use a site-relative path or HTTPS URL.");

const optionalLink = z.preprocess(
  (value) => value === "" ? null : value,
  internalOrHttpsLink.nullable(),
);

const slug = z.string().trim().min(1).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const price = z.preprocess(
  (value) => value === "" ? null : value,
  z.string().regex(/^\d+(?:\.\d{1,2})?$/).nullable(),
);
const nullableText = (max: number) => z.preprocess(
  (value) => value === "" ? null : value,
  z.string().trim().max(max).nullable(),
);

const productFieldsSchema = z.object({
  name: z.string().trim().min(1).max(240),
  slug,
  sku: z.preprocess(
    (value) => value === "" ? null : value,
    z.string().trim().max(120).nullable().optional(),
  ),
  sizes: z.array(z.string().trim().min(1).max(40)).max(50),
  categoryId: z.string().uuid(),
  description: z.string().trim().max(10000),
  price,
  salePrice: price,
  images: z.array(imageReference).max(20),
  ribbon: nullableText(80),
  sortOrder: z.number().int().min(0).max(100000),
  stock: z.number().int().min(0).max(1000000),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
}).strict();

function validateProductPrices(
  product: { price: string | null; salePrice: string | null },
  context: z.RefinementCtx,
) {
  if (product.salePrice === null) return;
  if (product.price === null) {
    context.addIssue({
      code: "custom",
      path: ["salePrice"],
      message: "Set a regular price before adding a sale price.",
    });
    return;
  }
  if (Number(product.salePrice) >= Number(product.price)) {
    context.addIssue({
      code: "custom",
      path: ["salePrice"],
      message: "Sale price must be lower than the regular price.",
    });
  }
}

export const productInputSchema = productFieldsSchema.superRefine(validateProductPrices);
export const productUpdateSchema = productFieldsSchema.extend({ id: z.string().uuid() }).superRefine(validateProductPrices);

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug,
  parentId: z.string().uuid().nullable(),
  image: optionalImage,
  sortOrder: z.number().int().min(0).max(100000),
  isActive: z.boolean(),
}).strict();

export const categoryUpdateSchema = z.object({
  id: z.string().uuid(),
  image: optionalImage.optional(),
  description: z.string().trim().max(5000).optional(),
  bannerImage: optionalImage.optional(),
  additionalImages: z.array(imageReference).max(20).optional(),
  sortOrder: z.number().int().min(0).max(100000).optional(),
  isActive: z.boolean().optional(),
}).strict();

export const bannerInputSchema = z.object({
  title: z.string().trim().min(1).max(240),
  subtitle: z.string().trim().max(2000),
  image: optionalImage,
  link: optionalLink,
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
}).strict();

export const bannerUpdateSchema = bannerInputSchema.extend({ id: z.string().uuid() }).strict();

export const tileInputSchema = z.object({
  label: z.string().trim().min(1).max(160),
  categoryId: z.string().uuid().nullable(),
  image: optionalImage,
  sortOrder: z.number().int().min(0).max(100000),
}).strict();

export const tileUpdateSchema = tileInputSchema.extend({ id: z.string().uuid() }).strict();

export const homepageSectionSchema = z.object({
  id: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  type: z.enum(homepageSectionTypes),
  eyebrow: z.string().trim().max(160),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(3000),
  image: optionalImage,
  href: internalOrHttpsLink,
  buttonText: z.string().trim().max(100),
  enabled: z.boolean(),
  sortOrder: z.number().int().min(0).max(1000),
  productSource: z.enum(["latest", "category", "featured", "selected"]),
  categorySlug: z.string().trim().max(180),
  productLimit: z.number().int().min(1).max(12),
  productIds: z.array(z.string().uuid()).max(24).default([]),
  collectionIds: z.array(z.string().uuid()).max(100).default([]),
}).strict();

export const homepageSectionsInputSchema = z.object({
  sections: z.array(homepageSectionSchema).min(1).max(30)
    .refine(
      (sections) => new Set(sections.map((section) => section.id)).size === sections.length,
      "Section IDs must be unique.",
    )
    .refine((sections) => sections.some((section) => section.enabled), "Keep at least one homepage section enabled."),
}).strict();

const pageSectionSchema = z.object({
  id: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  type: z.enum(["text", "image", "gallery", "cta", "download"]),
  heading: z.string().trim().max(240),
  body: z.string().trim().max(5000),
  images: z.array(imageReference).max(20),
  buttonText: z.string().trim().max(100),
  href: z.string().trim().max(2048).refine((value) => {
    if (value === "") return true;
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      return new URL(value).protocol === "https:";
    } catch {
      return false;
    }
  }, "Use a site-relative path or HTTPS URL."),
  documentUrl: z.string().trim().max(2048).refine((value) => {
      if (value === "") return true;
      if (value.startsWith("/documents/") && !value.includes("..") && !value.startsWith("//")) return true;
      try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname === "res.cloudinary.com";
      } catch {
        return false;
      }
    }, "Use a /documents path or Cloudinary HTTPS URL."),
  documentLabel: z.string().trim().max(160),
  enabled: z.boolean(),
  sortOrder: z.number().int().min(0).max(1000),
}).strict();

export const websitePageContentSchema = z.object({
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(5000),
  bannerImage: optionalImage,
  sections: z.array(pageSectionSchema).max(40)
    .refine((sections) => new Set(sections.map((section) => section.id)).size === sections.length, "Section IDs must be unique."),
}).strict();

export const websitePageUpdateSchema = z.object({
  slug: z.enum(websitePageSlugs),
  content: websitePageContentSchema,
}).strict();

export const mediaRegistrationSchema = z.object({
  publicId: z.string().trim().min(1).max(240).regex(/^mymumbai\/[a-zA-Z0-9_./-]+$/)
    .refine((value) => !value.includes(".."), "Invalid media identifier."),
  url: z.string().url().max(2048).refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "res.cloudinary.com";
    } catch {
      return false;
    }
  }, "Media must be stored on Cloudinary."),
  resourceType: z.enum(["image", "raw"]),
  format: z.string().trim().min(1).max(20).regex(/^[a-zA-Z0-9]+$/),
  bytes: z.number().int().min(1).max(25 * 1024 * 1024),
  originalFilename: z.string().trim().min(1).max(240),
}).strict();

export const orderStatusUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "processing", "paid", "shipped", "completed", "cancelled", "refunded"]),
}).strict();

export const enquiryStatusUpdateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "contacted", "resolved"]),
}).strict();
