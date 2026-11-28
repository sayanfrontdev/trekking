export function onRequestGet({ env }) {
  return Response.json({ key: env.GOOGLE_MAPS_BROWSER_KEY || "" }, { headers: { "Cache-Control": "no-store" } });
}
