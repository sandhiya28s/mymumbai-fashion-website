import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryLandingView from "@/components/category/CategoryLandingView";
import {
  getCategoryLandingBySlug,
  getCategoryMetadataBySlug,
  parseCategoryPage,
  parseCategorySort,
} from "@/lib/category-landing";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryMetadataBySlug(slug);
  if (!category) {
    return { title: "Category | MyMumbai Fashion & Designs" };
  }

  const description =
    category.description.trim().slice(0, 160) ||
    `Browse ${category.name} collections and products at MyMumbai Fashion & Designs in Ampang, Malaysia.`;
  const ogImage = category.bannerImage ?? category.image;

  return {
    title: `${category.name} | MyMumbai Fashion & Designs`,
    description,
    openGraph: {
      title: `${category.name} | MyMumbai Fashion & Designs`,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const pageRaw = Array.isArray(query.page) ? query.page[0] : query.page;
  const sortRaw = Array.isArray(query.sort) ? query.sort[0] : query.sort;

  const page = parseCategoryPage(pageRaw);
  const sort = parseCategorySort(sortRaw);

  const data = await getCategoryLandingBySlug(slug, { page, sort });
  if (!data) notFound();

  return <CategoryLandingView data={data} basePath={`/${slug}`} />;
}
