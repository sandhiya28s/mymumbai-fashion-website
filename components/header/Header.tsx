import SkipLink from "./SkipLink";
import NavClient from "./NavClient";
import { getMenu } from "@/lib/getMenu";
import { buildNavigationTree } from "@/lib/navigation-config";

export default async function Header() {
  const categories = await getMenu();
  const navItems = buildNavigationTree(categories);

  return (
    <>
      <SkipLink />

      <header role="banner" className="sticky top-0 z-50">
        <NavClient navItems={navItems} categories={categories} />
      </header>
    </>
  );
}
