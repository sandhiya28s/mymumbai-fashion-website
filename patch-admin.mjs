import fs from "node:fs";

const file = "components/admin/ProductsManager.tsx";
let s = fs.readFileSync(file, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
fs.copyFileSync(file, file + ".bak");

function rep(label, from, to) {
  const f = from.split("\n").join(eol);
  const t = to.split("\n").join(eol);
  const n = s.split(f).length - 1;
  if (n !== 1) {
    console.error("FAILED at " + label + ": found " + n + " matches (need exactly 1). Nothing was changed.");
    process.exit(1);
  }
  s = s.replace(f, () => t);
}

rep("1 ProductRecord",
  "  slug: string;\n  categoryId: string;\n  description: string;\n  price: string | null;",
  "  slug: string;\n  sku: string | null;\n  sizes: string[];\n  categoryId: string;\n  description: string;\n  price: string | null;");

rep("2 ProductDraft",
  "  slug: string;\n  categoryId: string;\n  description: string;\n  price: string;\n",
  "  slug: string;\n  sku: string;\n  sizes: string;\n  categoryId: string;\n  description: string;\n  price: string;\n");

rep("3 emptyDraft",
  "  slug: \"\",\n  categoryId: \"\",",
  "  slug: \"\",\n  sku: \"\",\n  sizes: \"\",\n  categoryId: \"\",");

rep("4 toDraft",
  "    slug: product.slug,",
  "    slug: product.slug,\n    sku: product.sku ?? \"\",\n    sizes: (product.sizes ?? []).join(\", \"),");

rep("5 sizeList helper",
  "function imagePaths(value: string) {",
  "function sizeList(value: string) {\n  return Array.from(new Set(value.split(\",\").map((size) => size.trim()).filter(Boolean)));\n}\n\nfunction imagePaths(value: string) {");

rep("6 payload",
  "      slug: draft.slug.trim(),",
  "      slug: draft.slug.trim(),\n      sku: draft.sku.trim() || null,\n      sizes: sizeList(draft.sizes),");

rep("7 form inputs",
  "          <label className={labelClass}>Parent category",
  "          <label className={labelClass}>SKU (unique product code)\n            <input value={draft.sku} onChange={(event) => update(\"sku\", event.target.value.toUpperCase())} className={inputClass} maxLength={40} placeholder=\"MM-KUR-0001\" />\n          </label>\n          <label className={labelClass}>Sizes (separate with commas)\n            <input value={draft.sizes} onChange={(event) => update(\"sizes\", event.target.value)} className={inputClass} placeholder=\"M, L, XL, XXL\" />\n            <span className=\"text-xs font-normal text-black/55\">Leave empty for products without sizes, such as sarees or garlands.</span>\n          </label>\n          <label className={labelClass}>Parent category");

fs.writeFileSync(file, s, "utf8");
console.log("DONE: 7 edits applied. Backup saved as ProductsManager.tsx.bak");