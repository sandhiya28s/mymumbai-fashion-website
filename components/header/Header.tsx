
import SkipLink from "./SkipLink";
import NavClient from "./NavClient";
import { getMenu } from "@/lib/getMenu";

export default async function Header() {
  const categories = await getMenu();

  return (
    <>
      <SkipLink />
      <header role="banner" className="sticky top-0 z-50">
        <NavClient categories={categories} />
      </header>
    </>
  );
}
