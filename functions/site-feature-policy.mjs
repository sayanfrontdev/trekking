import siteFeatures from "./site-feature-values.mjs";

export const featureEnabled = (name, flags = siteFeatures) => flags[name] !== false;

const apiRules = [
  [/^\/api\/admin\//, "ADMIN_PANEL", "ACCOUNTS"],
  [/^\/auth\/google(?:\/|$)/, "ACCOUNTS", "GOOGLE_SIGN_IN"],
  [/^\/auth\/apple(?:\/|$)/, "ACCOUNTS", "APPLE_SIGN_IN"],
  [/^\/api\/auth\/(?!logout$)/, "ACCOUNTS"],
  [/^\/api\/auth\/(?:login|setup-password)$/, "PASSWORD_SIGN_IN"],
  [/^\/api\/auth\/(?:forgot-password|reset-password)$/, "PASSWORD_RESET", "PASSWORD_SIGN_IN"],
  [/^\/api\/auth\/profile-image$/, "PROFILE_PHOTOS"],
  [/^\/api\/auth\/change-email$/, "EMAIL_CHANGES"],
  [/^\/api\/account\//, "ACCOUNTS", "ACCOUNT_HISTORY"],
  [/^\/api\/account\/decision-events$/, "DECISION_NOTIFICATIONS", "LIVE_UPDATES"],
  [/^\/api\/admin\/events$/, "LIVE_UPDATES"],
  [/^\/api\/(?:site-activity|admin\/site-activity(?:\/avatar)?)$/, "INSPECT_SHORTCUT_RESTRICTIONS", "ADMIN_PANEL", "ACCOUNTS"],
  [/^\/api\/admin\/inquiries(?:\/|$)/, "ADMIN_SUBMISSIONS"],
  [/^\/api\/admin\/accounts(?:\/|$)/, "ADMIN_ACCOUNTS"],
  [/^\/api\/(?:admin\/)?site-pages$/, "STORED_PAGE_CONTENT"],
  [/^\/api\/admin\/site-pages$/, "ADMIN_PAGE_EDITOR"],
  [/^\/api\/site-content$/, "REMOTE_SITE_CONTENT"],
  [/^\/api\/(?:admin\/)?site-promotion$/, "OFFER_BANNER"],
  [/^\/api\/chat$/, "AI_TRIP_GUIDE"],
  [/^\/api\/support-chat\//, "ACCOUNTS", "SUPPORT_CHAT"],
  [/^\/api\/support-chat\/inbox$/, "ADMIN_PANEL"],
  [/^\/api\/support-chat\/events$/, "LIVE_UPDATES"],
  [/^\/api\/support-chat\/avatar$/, "CHAT_AVATARS"],
  [/^\/api\/support-chat\/files\//, "CHAT_ATTACHMENTS"],
  [/^\/api\/(?:admin\/)?travel-photos(?:\/|$)/, "ACCOUNTS", "COMMUNITY_PHOTOS"],
  [/^\/api\/admin\/travel-photos(?:\/|$)/, "ADMIN_PHOTO_REVIEW"],
  [/^\/api\/gallery-reactions(?:\/|$)/, "GALLERY", "GALLERY_REACTIONS"],
  [/^\/api\/destination-weather$/, "DESTINATION_WEATHER"],
  [/^\/api\/destination-hotels$/, "DESTINATIONS", "DESTINATION_HOTELS"],
  [/^\/api\/booking-map-config$/, "BOOKING_REQUESTS", "ACCOUNTS", "BOOKING_MAP"],
  [/^\/api\/bookings$/, "BOOKING_REQUESTS", "ACCOUNTS"],
  [/^\/api\/bookings\//, "BOOKING_STATUS"],
  [/^\/api\/payments\//, "DEPOSIT_PAYMENTS", "BOOKING_STATUS"],
  [/^\/api\/inquiries\/planner$/, "TRIP_PLANNER"],
  [/^\/api\/inquiries\/contact$/, "CONTACT_FORM"],
  [/^\/api\/inquiries\/journey$/, "JOURNEY_ENQUIRIES"],
  [/^\/api\/newsletter$/, "NEWSLETTER"]
];

export function disabledApiFeature(url, method, flags = siteFeatures) {
  const path = url.pathname;
  const disabled = apiRules.find(([pattern, ...features]) =>
    pattern.test(path) && features.some(feature => !featureEnabled(feature, flags)));
  if (disabled) return true;
  if (path === "/api/site-pages" && !url.searchParams.has("key")) {
    return ["ADMIN_PANEL", "ACCOUNTS", "ADMIN_PAGE_EDITOR"].some(feature => !featureEnabled(feature, flags));
  }
  if (path.startsWith("/api/support-chat/") && url.searchParams.has("member") && !featureEnabled("ADMIN_PANEL", flags)) return true;
  if (/^\/api\/support-chat\/messages\/\d+$/.test(path)) {
    if (method === "PATCH") return !featureEnabled("CHAT_EDIT", flags);
    if (method === "DELETE") return !featureEnabled("CHAT_DELETE", flags);
  }
  if (path === "/api/travel-photos" && method === "POST") return !featureEnabled("COMMUNITY_UPLOADS", flags);
  if (path.startsWith("/api/gallery-reactions") && !["GET", "HEAD"].includes(method)) return !featureEnabled("ACCOUNTS", flags);
  return false;
}
