import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, inArray } from "drizzle-orm";
import { hash } from "bcryptjs";
import { config } from "dotenv";
import * as schema from "./schema";

config({ path: ".env.local" });

const menu: Record<string, string[]> = {
  "Engagement Tray": [],
  "Women Wear": ["Anarkali Dresses","Kurtis","Unstitch Suit Material","Readymade Suit","Wedding Saree","Kaanchipuram Pattu","Cotton Saree","Silk Saree","Chiffon Saree","Designer Saree","Tussar Silk","Lehengas","Ready-Made Blouse","Blouse Unstitch Material","Patiala Pant","Legging","Promo Legging","Cotton Silk Saree","Women Shirt","Nighty","Punjabi Suit"],
  "Gents Wear": ["Kather Shirts","Jippa","Men Sherwani","Gents Modi Suits","Kurta","Vesthi"],
  "Kids Wear": ["Kid's Lehengas","Kid's Kurta","Kids Kurtis","Kid's Jippa","Kid's Suit","Kid Gown","Kids Sherwani"],
  "Accessories": ["Choker","Earring","Sandal","Watch","Clutches","Bangles","Bracelet","Hair Accessories","Pottu"],
  "Organic Item": ["Organic Plate"],
  "Silver/Brass Item": ["Brass Item","Blender"],
  "Grocery": ["Prayer Item","Cash & Carry"],
  "Copper Item": [],
  "Tailoring": ["Blouse","Readymade Saree","Stitching","Ladies Kurtis","Punjabi Suits","Lehenga","Gents Kurta","Shirt","Pant","Dhoti","Blouse Padding","Latkan","Lining","Polyester Material","Thread"],
  "Home Deco": ["Satin Material","Artificial Flower","Wording","Rangoli Kolam","Door Gift","Engagement Tray","Artificial Maalai"],
  "Cosmetic": [],
  "Garlands": ["Wedding Garlands","Engagement Garlands","Bangle Ceremony Garlands","Prayer Garlands","Kondai Malai","Tray Decoration","Coconut Decoration","Stand Bouquet"],
};

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const legacyParentSlugs: Readonly<Record<string, string>> = {
  Accessories: "accesories",
};

const legacyChildNames: Readonly<Record<string, string>> = {
  "Women Wear|Anarkali Dresses": "Anarkali dresses",
  "Women Wear|Lehengas": "lenghas",
  "Kids Wear|Kid's Lehengas": "Kid's Lenghas",
  "Accessories|Earring": "Earing",
  "Accessories|Bracelet": "Braclet",
  "Tailoring|Punjabi Suits": "Panjabi Suits",
};

const childSlugOverrides: Readonly<Record<string, string>> = {
  "Women Wear|Kurtis": "kurtis-1",
};

const tileDefinitions = [
  ["KURTIS", "kurtis-1"], ["Suits", "readymade-suit"], ["Saree", "silk-saree"],
  ["Wedding Grand Lehenga", "lehengas"], ["Gents Jippa", "jippa"],
  ["Gents Short Kurta", "kurta"], ["MEN'S WEAR", "gents-wear"], ["Legging", "legging"],
  ["KIDS WEAR", "kid-s-suit"], ["KIDS WEAR", "kid-s-kurta"], ["CHOKER", "choker"],
  ["Marigold Artificial Flower", "artificial-flower"],
  ["Engagement Ring Trays/ trays", "home-deco-engagement-tray"],
] as const;

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const db = drizzle(neon(process.env.DATABASE_URL), { schema });
  let sort = 0;
  for (const [name, children] of Object.entries(menu)) {
    const parentSlug = slugify(name);
    let parent = await db.query.categories.findFirst({ where: (category, { eq }) => eq(category.slug, parentSlug) });
    const legacyParentSlug = legacyParentSlugs[name];
    if (legacyParentSlug) {
      const legacyParent = await db.query.categories.findFirst({
        where: (category, { eq }) => eq(category.slug, legacyParentSlug),
      });
      if (parent && legacyParent && parent.id !== legacyParent.id) {
        throw new Error(`Both "${parentSlug}" and legacy "${legacyParentSlug}" categories exist; resolve the duplicate before seeding.`);
      }
      if (!parent && legacyParent) {
        [parent] = await db.update(schema.categories)
          .set({ name, slug: parentSlug, sortOrder: sort, isActive: true })
          .where(eq(schema.categories.id, legacyParent.id))
          .returning();
      }
    }
    if (!parent) {
      [parent] = await db.insert(schema.categories)
        .values({ name, slug: parentSlug, sortOrder: sort, isActive: true })
        .onConflictDoNothing()
        .returning();
      parent ??= await db.query.categories.findFirst({ where: (category, { eq }) => eq(category.slug, parentSlug) });
    }
    sort += 1;
    if (!parent) throw new Error(`Could not create or find category "${name}".`);
    if (parent.name !== name || parent.sortOrder !== sort - 1 || !parent.isActive) {
      [parent] = await db.update(schema.categories)
        .set({ name, sortOrder: sort - 1, isActive: true })
        .where(eq(schema.categories.id, parent.id))
        .returning();
    }
    if (!parent) throw new Error(`Could not update category "${name}".`);

    let childSort = 0;
    for (const child of children) {
      const childKey = `${name}|${child}`;
      const baseSlug = childSlugOverrides[childKey] ?? slugify(child);
      const childrenRows = await db.query.categories.findMany({
        where: eq(schema.categories.parentId, parent.id),
      });
      const legacyName = legacyChildNames[childKey];
      let existingChild = childrenRows.find((row) => row.name === child)
        ?? (legacyName ? childrenRows.find((row) => row.name === legacyName) : undefined);
      const prefixedSlug = `${parentSlug}-${baseSlug}`;
      const childSlugOwner = await db.query.categories.findFirst({
        where: (category, { eq }) => eq(category.slug, baseSlug),
      });
      const childSlug = childSlugOwner && childSlugOwner.parentId !== parent.id ? prefixedSlug : baseSlug;
      if (!existingChild) {
        existingChild = childrenRows.find((row) => row.slug === childSlug || row.slug === prefixedSlug);
      }
      const finalSlug = childSlug;
      const slugOwner = await db.query.categories.findFirst({
        where: (category, { eq }) => eq(category.slug, finalSlug),
      });
      if (slugOwner && slugOwner.id !== existingChild?.id) {
        throw new Error(`Category slug "${finalSlug}" is already assigned to another category.`);
      }
      if (existingChild) {
        if (existingChild.name !== child || existingChild.slug !== finalSlug
          || existingChild.sortOrder !== childSort || !existingChild.isActive) {
          await db.update(schema.categories)
            .set({ name: child, slug: finalSlug, sortOrder: childSort, isActive: true })
            .where(eq(schema.categories.id, existingChild.id));
        }
      } else {
        const [childRow] = await db.insert(schema.categories)
          .values({ name: child, slug: finalSlug, parentId: parent.id, sortOrder: childSort, isActive: true })
          .returning();
        if (!childRow) throw new Error(`Could not create category "${child}" under "${name}".`);
      }
      childSort += 1;
    }
  }
  await db.update(schema.categories)
    .set({ isActive: false })
    .where(inArray(schema.categories.slug, [
      "trial", "additional-service", "book-online", "buy-now", "blog", "login", "shop", "services",
    ]));
  const existingBanner = await db.query.banners.findFirst({ where: (banner, { eq }) => eq(banner.sortOrder, 0) });
  if (!existingBanner) {
    await db.insert(schema.banners).values({ title: "YEAR END SALE", subtitle: "Discount up to 50%", isActive: true, sortOrder: 0 });
  } else if (existingBanner.title !== "YEAR END SALE" || existingBanner.subtitle !== "Discount up to 50%") {
    await db.update(schema.banners)
      .set({ title: "YEAR END SALE", subtitle: "Discount up to 50%" })
      .where(eq(schema.banners.id, existingBanner.id));
  }
  for (let i = 0; i < tileDefinitions.length; i++) {
    const [label, categorySlug] = tileDefinitions[i];
    const category = await db.query.categories.findFirst({
      where: (c, { eq }) => eq(c.slug, categorySlug),
    });
    const existingTile = await db.query.tiles.findFirst({ where: (tile, { eq }) => eq(tile.sortOrder, i) });
    if (existingTile) {
      await db.update(schema.tiles)
        .set({ label, categoryId: category?.id })
        .where(eq(schema.tiles.sortOrder, i));
    } else {
      await db.insert(schema.tiles).values({ label, categoryId: category?.id, sortOrder: i });
    }
  }
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    await db.insert(schema.admins).values({ email: process.env.ADMIN_EMAIL, passwordHash: await hash(process.env.ADMIN_PASSWORD, 12) }).onConflictDoNothing();
  }
  console.log("Seed completed");
}

main().catch((error) => { console.error(error); process.exit(1); });
