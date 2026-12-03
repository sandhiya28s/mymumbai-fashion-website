import fs from "node:fs";

const file = "app/api/admin/products/route.ts";
let s = fs.readFileSync(file, "utf8");
const eol = s.includes("\r\n") ? "\r\n" : "\n";
fs.copyFileSync(file, file + ".bak");

function rep(label, from, to, expected = 1) {
  const f = from.split("\n").join(eol);
  const t = to.split("\n").join(eol);
  const n = s.split(f).length - 1;
  if (n !== expected) {
    console.error("FAILED at " + label + ": found " + n + " matches (need " + expected + "). Nothing was changed.");
    process.exit(1);
  }
  s = s.split(f).join(t);
}

const dupUrl = "  if (duplicate) return NextResponse.json({ error: \"That product URL is already in use.\" }, { status: 409 });\n";
const skuMsg = "NextResponse.json({ error: \"That SKU is already used by another product.\" }, { status: 409 })";

rep("1 POST sku check",
  "    .where(eq(products.slug, parsed.data.slug)).limit(1);\n" + dupUrl,
  "    .where(eq(products.slug, parsed.data.slug)).limit(1);\n" + dupUrl +
  "  if (parsed.data.sku) {\n" +
  "    const [skuTaken] = await db.select({ id: products.id }).from(products)\n" +
  "      .where(eq(products.sku, parsed.data.sku)).limit(1);\n" +
  "    if (skuTaken) return " + skuMsg + ";\n" +
  "  }\n");

rep("2 PUT sku check",
  "    .where(and(eq(products.slug, values.slug), ne(products.id, id))).limit(1);\n" + dupUrl,
  "    .where(and(eq(products.slug, values.slug), ne(products.id, id))).limit(1);\n" + dupUrl +
  "  if (values.sku) {\n" +
  "    const [skuTaken] = await db.select({ id: products.id }).from(products)\n" +
  "      .where(and(eq(products.sku, values.sku), ne(products.id, id))).limit(1);\n" +
  "    if (skuTaken) return " + skuMsg + ";\n" +
  "  }\n");

rep("3 catch messages",
  "      return NextResponse.json({ error: \"That product URL is already in use.\" }, { status: 409 });",
  "      return NextResponse.json({ error: \"That product URL or SKU is already in use.\" }, { status: 409 });",
  2);

fs.writeFileSync(file, s, "utf8");
console.log("DONE: 3 edits applied. Backup saved as route.ts.bak");