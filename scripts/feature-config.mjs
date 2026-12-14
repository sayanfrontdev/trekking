import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export function readFeatureConfig(url) {
  const flags = {};
  for (const [index, line] of readFileSync(url, "utf8").split(/\r?\n/).entries()) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const match = /^\s*([A-Z][A-Z0-9_]*)\s*=\s*(true|false)\s*(?:#.*)?$/.exec(line);
    if (!match || Object.hasOwn(flags, match[1])) {
      throw new Error(`features.env line ${index + 1} must contain a unique FEATURE=true or FEATURE=false.`);
    }
    flags[match[1]] = match[2] === "true";
  }
  return flags;
}

export function readBundledMedia(root) {
  return readdirSync(path.join(root, "images"), { withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(?:jpe?g|png|svg|webp|ico|mp4)$/i.test(entry.name))
    .map(entry => `images/${entry.name}`)
    .sort();
}

export function configureBrowserApp(source, flags, bundledMedia) {
  const values = [
    ["/* SITE_FEATURE_VALUES */ {}", flags],
    ["/* BUNDLED_MEDIA */ []", bundledMedia]
  ];
  for (const [marker, value] of values) {
    if (!source.includes(marker)) throw new Error(`Missing app.js placeholder: ${marker}`);
    source = source.replace(marker, () => JSON.stringify(value));
  }
  return source;
}
