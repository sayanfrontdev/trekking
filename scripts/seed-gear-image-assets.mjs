import { readFile } from "node:fs/promises";
import { gearProduct, gearProducts } from "../shop-catalog.js";

const requestedIds = [...new Set(process.argv.slice(2))];
const products = requestedIds.length ? requestedIds.map(id => {
  const product = gearProduct(id);
  if (!product) throw new Error(`Unknown gear product: ${id}`);
  return product;
}) : gearProducts;
const sources = products.map(product => product.image);
if (!requestedIds.length) sources.unshift("/images/gear-hero.webp");
const chunkSize = 24_000;

for (const source of sources) {
  const bytes = await readFile(new URL(`..${source}`, import.meta.url));
  const key = source.split("/").pop();
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize);
    console.log(`INSERT INTO site_assets (asset_key, chunk_index, mime_type, data, size_bytes, updated_at)
VALUES ('${key}', ${offset / chunkSize}, 'image/webp', X'${chunk.toString("hex")}', ${bytes.length}, datetime('now'))
ON CONFLICT(asset_key, chunk_index) DO NOTHING;`);
  }
}
