import type { MetadataRoute } from "next";
import { fallbackMenu } from "@/lib/menu";
export default function sitemap(): MetadataRoute.Sitemap {
  const base="https://mymumbai2u.com";
  return [base,"","shop","services","blog","book-online","buy-now","additional-service","login"].concat(fallbackMenu.map(item=>item.slug)).filter((v,i,a)=>a.indexOf(v)===i).map(path=>({url:path?`${base}/${path}`:base,lastModified:new Date()}));
}
