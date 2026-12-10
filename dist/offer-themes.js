export const offerThemes = {
  christmas: { label: "Christmas", icon: "🎅", particles: ["❄", "✦", "❄"] },
  newyear: { label: "New Year", icon: "🎆", particles: ["✦", "✧", "✶"] },
  diwali: { label: "Diwali", icon: "🪔", particles: ["✧", "✦", "✶"] },
  holi: { label: "Holi", icon: "🎨", particles: ["●", "✷", "●"] },
  winter: { label: "Winter", icon: "⛄", particles: ["❄", "❅", "❆"] },
  summer: { label: "Summer", icon: "☀️", particles: ["✦", "·", "✧"] },
  monsoon: { label: "Monsoon", icon: "🌦️", particles: ["💧", "·", "💧"] },
  trekking: { label: "Trekking", icon: "⛰️", particles: ["✦", "·", "✧"] },
  travel: { label: "Travel", icon: "🧭", particles: ["✧", "✦", "·"] },
  savings: { label: "Special offer", icon: "🏷️", particles: ["✦", "✧", "✦"] },
  none: { label: "No animation" }
};

const themesByText = [
  ["christmas", /\b(christmas|chrismas|crismas|xmas|santa|noel|yuletide)\b|क्रिसमस|বড়দিন/i],
  ["newyear", /\bnew[\s-]+year\b|\bcountdown to midnight\b/i],
  ["diwali", /\b(diwali|deepavali|deepawali|festival of lights)\b|दिवाली|दीपावली|দীপাবলি/i],
  ["holi", /\b(holi|festival of colou?rs)\b|होली|হোলি/i],
  ["winter", /\b(winter|snow|snowfall|snowy|skiing)\b/i],
  ["summer", /\b(summer|sunshine|sunny|beach)\b/i],
  ["monsoon", /\b(monsoon|rainy season|rainy days)\b/i],
  ["trekking", /\b(trek|treks|trekking|mountains?|hiking|hikes?|himalayas?|summit)\b/i],
  ["travel", /\b(travel|tours?|journeys?|getaways?|weekend|escapes?|departures?)\b/i]
];

export function offerTheme(promotion) {
  if (Object.hasOwn(offerThemes, promotion.theme)) return promotion.theme;
  // An explicit theme takes precedence over December used as a season label.
  for (const text of [promotion.title, promotion.message]) {
    const match = themesByText.find(([, pattern]) => pattern.test(text || ""));
    if (match) return match[0];
  }
  if (/\bdecember\b/i.test(promotion.title || "")) return "christmas";
  return promotion.kind === "announcement" ? "none" : "savings";
}
