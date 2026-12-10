import { readFileSync } from "node:fs";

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

export function browserFeatureConfig(source, flags) {
  const marker = "/* SITE_FEATURE_VALUES */ {}";
  if (!source.includes(marker)) throw new Error("Feature config placeholder is missing from app.js.");
  return source.replace(marker, JSON.stringify(flags, null, 2));
}
