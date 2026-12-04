import type { Metadata } from "next";
import CategoryLandingView from "@/components/category/CategoryLandingView";
import {
  getCollectionsLandingData,
  parseCategoryPage,
  parseCategorySort,
} from "@/lib/category-landing";

export const metadata: Metadata = {
  title: "Collections | MyMumbai Fashion & Designs",
  description:
    "Explore Home Decoration, Garlands, Metalware, Organic Items, Grocery, Cosmetics and Tailoring collections at MyMumbai Fashion & Designs.",
};

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function CollectionsPage({ searchParams }: Props) {
  const query = await searchParams;
  const pageRaw = Array.isArray(query.page) ? query.page[0] : query.page;
  const sortRaw = Array.isArray(query.sort) ? query.sort[0] : query.sort;

  const page = parseCategoryPage(pageRaw);
  const sort = parseCategorySort(sortRaw);

  const data = await getCollectionsLandingData({ page, sort });

  return (
    <CategoryLandingView
      data={data}
      basePath="/collections"
      isCollectionsPage
    />
  );
}
