import { featureEnabled } from "../site-feature-policy.mjs";

export function onRequestGet({ env }) {
  if (["BOOKING_REQUESTS", "BOOKING_MAP", "ACCOUNTS"].some(name => !featureEnabled(name))) return new Response(null, { status: 404 });
  return Response.json({ key: env.GOOGLE_MAPS_BROWSER_KEY || "" }, { headers: { "Cache-Control": "no-store" } });
}
