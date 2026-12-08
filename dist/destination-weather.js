import { bookingDestinations } from "./booking-destinations.js";

const indianTime = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const numbers = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const refreshDelay = 5 * 60_000;
const effectKey = "trekking-weather-effects";
const conditionBase = code => typeof code === "string" ? code.split("_")[0] : "";

export function labelCondition(code) {
  const name = conditionBase(code);
  const labels = { clearsky: "Clear", fair: "Mostly clear", partlycloudy: "Partly cloudy", cloudy: "Cloudy", fog: "Fog" };
  if (Object.hasOwn(labels, name)) return labels[name];
  const match = /^(light|heavy)?s?(rain|sleet|snow)(showers)?(andthunder)?$/.exec(name);
  if (!match) return "";
  const label = [match[1], match[2], match[3], match[4] && "with thunder"].filter(Boolean).join(" ");
  return label[0].toUpperCase() + label.slice(1);
}

function weatherTheme(weather) {
  const code = typeof weather.condition === "string" ? weather.condition : "";
  const condition = conditionBase(code);
  if (weather.temperature < 0) return "frost";
  if (condition.includes("snow")) return "snow";
  if (/rain|sleet/.test(condition)) return "rain";
  if (condition === "fog") return "fog";
  if (condition.includes("cloudy")) return "cloud";
  if (/^(clearsky|fair)$/.test(condition)) return code.endsWith("_night") ? "night" : "sun";
  return "";
}

function makeParticles(effect, type) {
  const density = matchMedia("(max-width: 767px)").matches ? 16 : 28;
  const particles = type === "rain" ? density : ["snow", "frost"].includes(type) ? density - 4 : 0;
  const nodes = [];
  for (let index = 0; index < particles; index++) {
    const particle = document.createElement("span");
    particle.style.setProperty("--weather-x", `${100 * (index + Math.random()) / particles}%`);
    particle.style.setProperty("--weather-delay", `-${Math.random() * (type === "rain" ? 2 : 14)}s`);
    particle.style.setProperty("--weather-duration", `${type === "rain" ? .9 + Math.random() * .8 : 6 + Math.random() * 9}s`);
    particle.style.setProperty("--weather-size", `${type === "rain" ? 17 + Math.random() * 18 : 2 + Math.random() * 4}px`);
    nodes.push(particle);
  }
  effect.replaceChildren(...nodes);
}

export function mountDestinationWeather(root, slug, signal) {
  const location = bookingDestinations.get(slug);
  if (!location || signal.aborted) return;
  const card = document.createElement("section");
  card.className = "destination-weather";
  card.setAttribute("aria-label", `Current weather at ${location.point}`);
  card.innerHTML = `
    <div class="destination-weather-heading"><h2>Current weather</h2><button type="button" data-weather-toggle aria-pressed="true" hidden><i class="bi bi-stars" aria-hidden="true"></i> Weather effects</button></div>
    <div class="destination-weather-location"></div>
    <div class="destination-weather-reading" role="status">Loading forecast…</div>
    <div class="destination-weather-details" hidden></div>
    <p class="destination-weather-source" hidden><time></time> <a href="https://api.met.no/weatherapi/locationforecast/2.0/documentation">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>`;
  const hero = root.querySelector(".page-hero .container");
  if (hero) hero.append(card);
  else {
    const wrapper = document.createElement("div");
    wrapper.className = "container destination-weather-wrap";
    wrapper.append(card);
    root.prepend(wrapper);
  }
  const reading = card.querySelector(".destination-weather-reading");
  const details = card.querySelector(".destination-weather-details");
  const source = card.querySelector(".destination-weather-source");
  const toggle = card.querySelector("[data-weather-toggle]");
  card.querySelector(".destination-weather-location").textContent = location.point;
  const effect = document.createElement("div");
  effect.className = "destination-weather-effect";
  effect.setAttribute("aria-hidden", "true");
  effect.hidden = true;
  document.body.append(effect);
  let enabled = true;
  let theme = "";
  let updated = 0;
  let loading = false;
  try { enabled = localStorage.getItem(effectKey) !== "off"; } catch { /* Effects work without storage. */ }

  function applyTheme() {
    toggle.hidden = !theme;
    toggle.setAttribute("aria-pressed", String(enabled));
    effect.hidden = !theme || !enabled;
    if (effect.dataset.theme !== theme) {
      effect.dataset.theme = theme;
      makeParticles(effect, theme);
    }
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem(effectKey, enabled ? "on" : "off"); } catch { /* Keep the current visit's preference. */ }
    applyTheme();
  }, { signal });

  async function refresh() {
    if (loading || signal.aborted || document.hidden || Date.now() - updated < refreshDelay) return;
    loading = true;
    try {
      const response = await fetch(`/api/destination-weather?${new URLSearchParams({ destination: slug })}`, { signal });
      if (!response.ok) throw new Error("Forecast unavailable");
      const weather = await response.json();
      if (!Number.isFinite(weather.temperature) || !Number.isFinite(Date.parse(weather.time))) throw new Error("Invalid forecast");
      if (signal.aborted) return;
      const temperature = document.createElement("strong");
      temperature.textContent = `${numbers.format(weather.temperature)} °C`;
      const condition = document.createElement("span");
      condition.textContent = [labelCondition(weather.condition), weather.temperature < 0 && "Below freezing"].filter(Boolean).join(" · ");
      if (reading.textContent !== temperature.textContent + condition.textContent) reading.replaceChildren(temperature, condition);
      details.textContent = [
        Number.isFinite(weather.humidity) && `Humidity ${numbers.format(weather.humidity)}%`,
        Number.isFinite(weather.windSpeed) && `Wind ${numbers.format(weather.windSpeed * 3.6)} km/h`
      ].filter(Boolean).join(" · ");
      details.hidden = !details.textContent;
      const timestamp = source.querySelector("time");
      timestamp.dateTime = weather.time;
      timestamp.textContent = `Estimate for ${indianTime.format(new Date(weather.time))} IST ·`;
      source.hidden = false;
      theme = weatherTheme(weather);
      applyTheme();
    } catch {
      if (signal.aborted) return;
      reading.textContent = "Current weather is temporarily unavailable.";
      details.hidden = source.hidden = true;
      theme = "";
      applyTheme();
    } finally {
      updated = Date.now();
      loading = false;
    }
  }

  const timer = setInterval(refresh, refreshDelay);
  document.addEventListener("visibilitychange", refresh, { signal });
  signal.addEventListener("abort", () => {
    clearInterval(timer);
    effect.remove();
    card.remove();
  }, { once: true });
  refresh();
}
