
import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  jsonb,
  numeric,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import type { HomepageSection } from "@/lib/homepage-sections";
import type { WebsitePageContent } from "@/lib/website-pages";

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  parentId: uuid("parent_id"),
  image: text("image"),
  description: text("description").default("").notNull(),
  bannerImage: text("banner_image"),
  additionalImages: text("additional_images").array().default([]).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  sku: text("sku").unique(),
  sizes: text("sizes").array().default([]).notNull(),
  categoryId: uuid("category_id").notNull(),
  description: text("description").default("").notNull(),
  price: numeric("price"),
  salePrice: numeric("sale_price"),
  images: text("images").array().default([]).notNull(),
  ribbon: text("ribbon"),
  sourceUrl: text("source_url"),
  sortOrder: integer("sort_order").default(0).notNull(),
  stock: integer("stock").default(0).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const enquiries = pgTable("enquiries", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  subject: text("subject").default("").notNull(),
  message: text("message").default("").notNull(),
  status: text("status").default("new").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  address: text("address").default("").notNull(),
  items: jsonb("items").notNull(),
  total: numeric("total").default("0").notNull(),
  status: text("status").default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const banners = pgTable("banners", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").default("").notNull(),
  image: text("image"),
  link: text("link"),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const tiles = pgTable("tiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  label: text("label").notNull(),
  categoryId: uuid("category_id"),
  image: text("image"),
  sortOrder: integer("sort_order").default(0).notNull(),
});

export const homepageContent = pgTable("homepage_content", {
  id: text("id").primaryKey(),
  draftSections: jsonb("draft_sections").$type<HomepageSection[]>().notNull(),
  publishedSections: jsonb("published_sections").$type<HomepageSection[]>().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const websitePages = pgTable("website_pages", {
  slug: text("slug").primaryKey(),
  draftContent: jsonb("draft_content").$type<WebsitePageContent>().notNull(),
  publishedContent: jsonb("published_content").$type<WebsitePageContent>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  publicId: text("public_id").notNull().unique(),
  url: text("url").notNull(),
  resourceType: text("resource_type").notNull(),
  format: text("format").notNull(),
  bytes: integer("bytes").notNull(),
  originalFilename: text("original_filename").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const admins = pgTable("admins", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});

// BLOG CATEGORIES

export const blogCategories = pgTable("blog_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").default("").notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// BLOG POSTS

export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    excerpt: text("excerpt").default("").notNull(),
    content: text("content").default("").notNull(),
    featuredImage: text("featured_image"),
    featuredImageAlt: text("featured_image_alt").default("").notNull(),
    additionalImages: text("additional_images").array().default([]).notNull(),
    categoryId: uuid("category_id").references(() => blogCategories.id, {
      onDelete: "set null",
    }),
    status: text("status").default("draft").notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    seoTitle: text("seo_title").default("").notNull(),
    seoDescription: text("seo_description").default("").notNull(),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("blog_posts_status_published_idx").on(
      table.status,
      table.publishedAt
    ),
    index("blog_posts_category_idx").on(table.categoryId),
  ]
);

// BLOG RELATIONS

export const blogCategoriesRelations = relations(
  blogCategories,
  ({ many }) => ({
    posts: many(blogPosts),
  })
);

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
  category: one(blogCategories, {
    fields: [blogPosts.categoryId],
    references: [blogCategories.id],
  }),
}));
