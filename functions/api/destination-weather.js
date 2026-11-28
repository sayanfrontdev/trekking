import { handleDestinationWeather } from "../destination-weather.mjs";

export function onRequest({ request }) {
  return handleDestinationWeather(request.method, new URL(request.url));
}
