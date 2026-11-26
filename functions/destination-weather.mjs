import { bookingDestinations } from "../booking-destinations.js";

const forecastCache = new Map();
const pendingForecasts = new Map();
const refreshInterval = 3 * 60 * 60 * 1000; // MET Norway's minimum interval for global locations.

async function fetchForecast(slug, point, cached) {
  const query = new URLSearchParams({ lat: point.lat, lon: point.lon, altitude: point.elevation });
  const headers = { "User-Agent": "TREKKING Weather/1.0 (+https://trekking.trekking-india.workers.dev/contact)" };
  if (cached?.lastModified) headers["If-Modified-Since"] = cached.lastModified;

  const response = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?${query}`, {
    headers,
    signal: AbortSignal.timeout(8_000)
  });
  const unchanged = response.status === 304 && cached;
  if (!unchanged && !response.ok) throw new Error(`Weather provider returned ${response.status}`);
  const forecast = unchanged ? cached.forecast : (await response.json()).properties;
  if (!forecast?.timeseries?.length) throw new Error("Weather forecast was empty");

  const expires = Date.parse(response.headers.get("Expires"));
  forecastCache.set(slug, {
    forecast,
    expires: Math.max(Date.now() + refreshInterval, expires || 0),
    lastModified: response.headers.get("Last-Modified") || cached?.lastModified
  });
  return forecast;
}

async function getForecast(slug, point) {
  const cached = forecastCache.get(slug);
  if (cached?.expires > Date.now()) return cached.forecast;
  if (!pendingForecasts.has(slug)) {
    pendingForecasts.set(slug, fetchForecast(slug, point, cached).finally(() => pendingForecasts.delete(slug)));
  }
  return pendingForecasts.get(slug);
}

export async function handleDestinationWeather(method, url) {
  if (method !== "GET") return Response.json({ error: "Use GET to read destination weather." }, { status: 405, headers: { Allow: "GET" } });
  const slug = url.searchParams.get("destination");
  const point = bookingDestinations.get(slug);
  if (!point) return Response.json({ error: "Unknown booking destination." }, { status: 404 });

  try {
    const forecast = await getForecast(slug, point);
    const now = Date.now();
    const current = forecast.timeseries.reduce((closest, entry) =>
      Math.abs(Date.parse(entry.time) - now) < Math.abs(Date.parse(closest.time) - now) ? entry : closest
    );
    const values = current.data?.instant?.details;
    if (!Number.isFinite(values?.air_temperature)) throw new Error("Temperature was unavailable");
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
      precipitationHours: hours
    }, { headers: { "Cache-Control": "public, max-age=300" } });
  } catch {
    return Response.json({ error: "Current weather is temporarily unavailable." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
