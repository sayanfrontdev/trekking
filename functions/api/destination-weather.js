import { handleDestinationWeather } from "../destination-weather.mjs";
import { featureEnabled } from "../site-feature-policy.mjs";

export function onRequest({ request }) {
  if (!featureEnabled("DESTINATION_WEATHER")) return new Response(null, { status: 404 });
  return handleDestinationWeather(request.method, new URL(request.url), globalThis.caches?.default);
}
