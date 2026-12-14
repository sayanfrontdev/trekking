import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { configureBrowserApp, readBundledMedia, readFeatureConfig } from "./feature-config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "dist");
const flags = readFeatureConfig(path.join(root, "features.env"));
const app = configureBrowserApp(await readFile(path.join(root, "app.js"), "utf8"), flags, readBundledMedia(root));
await writeFile(path.join(root, "functions", "site-feature-values.mjs"),
  `// Generated from features.env by npm run build.\nexport default ${JSON.stringify(flags, null, 2)};\n`);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of await readdir(root, { withFileTypes: true })) {
  if (entry.name === "app.js") {
    await writeFile(path.join(output, entry.name), app);
  } else if (entry.isFile() && /\.(?:html|css|js)$/i.test(entry.name)) {
    await cp(path.join(root, entry.name), path.join(output, entry.name));
  } else if (entry.isDirectory() && ["images", "vendor"].includes(entry.name)) {
    await cp(path.join(root, entry.name), path.join(output, entry.name), { recursive: true });
  }
}
