import { bookingDestinations } from "../booking-destinations.js";

const forecastCache = new Map();
const pendingForecasts = new Map();
const hour = 60 * 60 * 1000;
const refreshInterval = 3 * hour;
const fallbackAge = 24 * hour;
const retryDelay = 60_000;

function currentEntry(forecast, now) {
  let closest;
  let distance = 3 * hour;
  for (const entry of forecast?.timeseries ?? []) {
    const difference = Math.abs(Date.parse(entry?.time) - now);
    if (difference <= distance && Number.isFinite(entry?.data?.instant?.details?.air_temperature)) {
      closest = entry;
      distance = difference;
    }
  }
  return closest;
}

async function fetchForecast(point, cached) {
  const query = new URLSearchParams({ lat: point.lat, lon: point.lon, altitude: point.elevation });
  const headers = { "User-Agent": "TREKKING Weather/1.0 (+https://trekking.trekking-india.workers.dev/contact)" };
  if (cached?.lastModified) headers["If-Modified-Since"] = cached.lastModified;

  const response = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?${query}`, {
    headers,
    signal: AbortSignal.timeout(8_000)
  });
  const unchanged = response.status === 304 && cached;
  if (!unchanged && !response.ok) {
    const retryAfter = response.headers.get("Retry-After");
    const retryAt = /^\d+$/.test(retryAfter) ? Date.now() + Number(retryAfter) * 1000 : Date.parse(retryAfter);
    throw Object.assign(new Error(`Weather provider returned ${response.status}`), { retryAt });
  }
  const forecast = unchanged ? cached.forecast : (await response.json()).properties;
  const now = Date.now();
  if (!Array.isArray(forecast?.timeseries) || !currentEntry(forecast, now)) throw new Error("No weather estimate near the current time");

  const expires = Date.parse(response.headers.get("Expires"));
  return {
    forecast,
    validatedAt: now,
    refreshAt: Math.max(now + refreshInterval, expires || 0),
    lastModified: response.headers.get("Last-Modified") || (unchanged ? cached.lastModified : null)
  };
}

async function refreshForecast(slug, point, cached) {
  let result;
  try {
    result = await fetchForecast(point, cached);
  } catch (error) {
    const latest = forecastCache.get(slug);
    if (latest?.refreshAt > Date.now()) return latest;
    console.warn("Destination weather refresh failed", { destination: slug, error: error.message });
    const previous = Date.now() - cached?.validatedAt < fallbackAge ? cached : null;
    result = { ...previous, retryAt: Math.max(Date.now() + retryDelay, error.retryAt || 0) };
  }
  forecastCache.set(slug, result);
  return result;
}

function getLocalForecast(slug, point, cached) {
  if (!pendingForecasts.has(slug)) {
    pendingForecasts.set(slug, refreshForecast(slug, point, cached).finally(() => pendingForecasts.delete(slug)));
  }
  return pendingForecasts.get(slug);
}

async function getForecast(slug, point, url, edgeCache) {
  let cached = forecastCache.get(slug);
  const now = Date.now();
  if (Math.max(cached?.refreshAt || 0, cached?.retryAt || 0) > now) return cached;
  if (!edgeCache) return getLocalForecast(slug, point, cached);

  const cacheKey = new URL("/api/destination-weather-cache", url.origin);
  cacheKey.searchParams.set("destination", slug);
  try {
    const response = await edgeCache.match(cacheKey.href);
    const shared = response && await response.json();
    if (shared && (shared.validatedAt || 0) >= (cached?.validatedAt || 0)) {
      cached = shared;
      forecastCache.set(slug, shared);
    }
  } catch { /* The in-memory cache is still available if the edge cache fails. */ }
  if (Math.max(cached?.refreshAt || 0, cached?.retryAt || 0) > Date.now()) return cached;

  const result = await refreshForecast(slug, point, cached);
  // Store parsed data between Worker requests, keeping the last forecast past its refresh time.
  const keepUntil = Math.max((result.validatedAt || 0) + fallbackAge, result.retryAt || 0);
  const maxAge = Math.max(1, Math.ceil((keepUntil - Date.now()) / 1000));
  try {
    await edgeCache.put(cacheKey.href, Response.json(result, { headers: { "Cache-Control": `max-age=${maxAge}` } }));
  } catch { /* The forecast remains available in memory. */ }
  return result;
}

export async function handleDestinationWeather(method, url, edgeCache) {
  if (method !== "GET") return Response.json({ error: "Use GET to read destination weather." }, { status: 405, headers: { Allow: "GET" } });
  const slug = url.searchParams.get("destination");
  const point = bookingDestinations.get(slug);
  if (!point) return Response.json({ error: "Unknown booking destination." }, { status: 404 });

  const cached = await getForecast(slug, point, url, edgeCache);
  const now = Date.now();
  const current = now - cached.validatedAt < fallbackAge && currentEntry(cached.forecast, now);
  if (!current) {
    const retryAfter = Math.max(1, Math.ceil(((cached.retryAt || now + retryDelay) - now) / 1000));
    return Response.json({ error: "Current weather is temporarily unavailable." }, {
      status: 503, headers: { "Cache-Control": "no-store", "Retry-After": String(retryAfter) }
    });
  }
  const stale = cached.refreshAt <= now;
  const values = current.data.instant.details;
  const periods = [[1, current.data.next_1_hours], [6, current.data.next_6_hours]];
  const [hours, period] = periods.find(([, data]) => data) || [];
  return Response.json({
    time: current.time,
    temperature: values.air_temperature,
    humidity: values.relative_humidity,
    windSpeed: values.wind_speed,
    windDirection: values.wind_from_direction,
    cloudCover: values.cloud_area_fraction,
    seaLevelPressure: values.air_pressure_at_sea_level,
    condition: period?.summary?.symbol_code,
    precipitation: period?.details?.precipitation_amount,
    precipitationHours: hours,
    stale
  }, { headers: { "Cache-Control": `public, max-age=${stale ? 60 : 300}` } });
}
