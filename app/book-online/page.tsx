import EmptyPage from "@/components/EmptyPage";
import WebsitePageView from "@/components/WebsitePageView";
import { getWebsitePageContent } from "@/lib/website-page-data";
export const metadata = { title: "Book Online | MyMumbai Fashion & Designs" };
export default async function BookOnline({ searchParams }: { searchParams?: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const query = searchParams ? await searchParams : {};
  const page = await getWebsitePageContent("book-online", query.preview === "draft");
  return page ? <WebsitePageView page={page} /> : <EmptyPage title="Book Online" />;
}
