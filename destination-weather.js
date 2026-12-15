import { bookingDestinations } from "./booking-destinations.js";

const indianTime = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const numbers = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const refreshDelay = 5 * 60_000;
const retryDelay = 60_000;
const lastEstimateAge = 3 * 60 * 60_000;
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

const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const weatherToggle = '<button type="button" data-weather-toggle aria-pressed="true" hidden><i class="bi bi-stars" aria-hidden="true"></i> Weather effects</button>';
const weatherCredit = '<a href="https://docs.api.met.no/doc/locationforecast/Locationforecast.html">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>';

function weatherTheme(weather) {
  const code = typeof weather.condition === "string" ? weather.condition : "";
  const condition = conditionBase(code);
  if (condition.includes("snow")) return "snow";
  if (condition.includes("sleet")) return "sleet";
  if (condition.includes("rain")) return "rain";
  if (weather.temperature < 0) return "frost";
  if (condition === "fog") return "fog";
  if (condition.includes("cloudy")) return "cloud";
  if (/^(clearsky|fair)$/.test(condition)) return code.endsWith("_night") ? "night" : "sun";
  return "";
}

function makeParticles(count, className, duration, sizeRem) {
  return Array.from({ length: count }, (_, index) => {
    const particle = document.createElement("span");
    particle.className = className;
    particle.style.setProperty("--weather-x", `${100 * (index + Math.random()) / count}%`);
    particle.style.setProperty("--weather-y", `${Math.random() * 100}%`);
    particle.style.setProperty("--weather-delay", `-${Math.random() * duration * 4}s`);
    particle.style.setProperty("--weather-duration", `${duration * (.8 + Math.random() * .4)}s`);
    particle.style.setProperty("--weather-size", `${sizeRem * (.55 + Math.random() * .85)}rem`);
    return particle;
  });
}

function createWeatherEffect(parent, compact = false) {
  const effect = document.createElement("div");
  effect.className = "destination-weather-effect";
  if (compact) effect.classList.add("is-card-effect");
  effect.setAttribute("aria-hidden", "true");
  effect.hidden = true;
  effect.innerHTML = '<div class="weather-particles"></div>';
  parent.append(effect);
  return effect;
}

function renderEffect(effect, weather) {
  const compact = effect.classList.contains("is-card-effect");
  const theme = weather ? weatherTheme(weather) : "";
  const condition = conditionBase(weather?.condition);
  const wet = theme === "rain" || theme === "sleet";
  const snow = theme === "snow" || theme === "sleet" || theme === "frost";
  const rate = weather?.precipitationHours > 0 && Number.isFinite(weather.precipitation)
    ? weather.precipitation / weather.precipitationHours : 0;
  const symbolIntensity = condition.startsWith("heavy") ? .85 : condition.startsWith("light") ? .15 : .4;
  const intensity = Math.min(1, Math.max(symbolIntensity, rate / 6));
  const speed = Number.isFinite(weather?.windSpeed) ? Math.max(0, weather.windSpeed) : 0;
  const direction = Number.isFinite(weather?.windDirection) ? weather.windDirection : 270;
  const wind = Math.min(1, speed / 15);
  const drift = -Math.sin(direction * Math.PI / 180) * wind * .55;
  const windCount = speed >= 5 ? Math.round((compact ? 5 : 10) * wind) + 1 : 0;
  const rainCount = wet ? Math.round((compact ? 7 : 15) + (compact ? 24 : 66) * intensity) : 0;
  const snowCount = snow ? Math.round((compact ? 6 : 13) + (compact ? 11 : 26) * intensity) : 0;
  const storm = condition.includes("andthunder");
  const signature = [theme, rainCount, snowCount, windCount, intensity, wind, direction, storm].join("/");
  if (effect.dataset.signature === signature) return;
  effect.dataset.signature = signature;
  effect.dataset.theme = theme || (windCount ? "wind" : "");
  effect.toggleAttribute("data-storm", storm);
  effect.style.setProperty("--weather-drift", `${drift * 100}cqh`);
  effect.style.setProperty("--weather-tilt", `${-Math.atan(drift) * 180 / Math.PI}deg`);
  effect.style.setProperty("--weather-wind-angle", `${direction + 90}deg`);
  effect.style.setProperty("--weather-rain-opacity", .4 + intensity * .42);
  effect.style.setProperty("--weather-rain-shade", .08 + intensity * .14);
  const particles = effect.querySelector(".weather-particles");
  particles.replaceChildren(
    ...makeParticles(rainCount, "weather-drop", (compact ? 1.1 : 1.55) - intensity * .52, .8125 + intensity * 1.1875),
    ...makeParticles(snowCount, "weather-flake", compact ? 5 : 9, .3125 + intensity * .125),
    ...makeParticles(windCount, "weather-streak", 3.4 - wind * 2.1, (compact ? 2.25 : 4.0625) + wind * 3)
  );
  if (storm) {
    const bolt = document.createElement("div");
    bolt.className = "weather-lightning";
    particles.append(bolt);
  }
}

function bindWeatherPointer(effect, signal) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = document.createElement("div");
  pointer.className = "weather-pointer";
  const bursts = document.createElement("div");
  bursts.className = "weather-bursts";
  effect.append(pointer, bursts);
  let frame = 0;
  let x;
  let y;

  function clearPointer() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer.classList.remove("is-visible");
  }

  const visibility = new MutationObserver(() => {
    if (effect.hidden) {
      clearPointer();
      bursts.replaceChildren();
    }
  });
  visibility.observe(effect, { attributeFilter: ["hidden"] });
  reducedMotion.addEventListener("change", () => {
    clearPointer();
    bursts.replaceChildren();
  }, { signal });

  window.addEventListener("pointermove", event => {
    if (effect.hidden || reducedMotion.matches || event.pointerType !== "mouse") return;
    x = event.clientX;
    y = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      pointer.style.transform = `translate(${x}px, ${y}px)`;
      pointer.classList.add("is-visible");
    });
  }, { passive: true, signal });
  document.documentElement.addEventListener("pointerleave", clearPointer, { signal });
  window.addEventListener("blur", clearPointer, { signal });
  window.addEventListener("click", event => {
    if (effect.hidden || reducedMotion.matches || !event.detail || !(event.target instanceof Element) ||
        event.target.closest("[data-weather-toggle]")) return;
    const burst = document.createElement("div");
    burst.className = "weather-burst";
    burst.dataset.theme = effect.dataset.theme;
    burst.style.left = `${event.clientX}px`;
    burst.style.top = `${event.clientY}px`;
    if (burst.dataset.theme === "rain" || burst.dataset.theme === "sleet") {
      for (let index = 0; index < 7; index += 1) {
        const drop = document.createElement("span");
        drop.className = "weather-splash-drop";
        drop.style.setProperty("--splash-x", `${(index - 3) * (.5 + Math.random() * .28)}rem`);
        drop.style.setProperty("--splash-y", `${-(.65 + Math.random() * 1.05)}rem`);
        burst.append(drop);
      }
    }
    if (bursts.childElementCount >= 8) bursts.firstElementChild.remove();
    bursts.append(burst);
    setTimeout(() => burst.remove(), 1000);
  }, { passive: true, capture: true, signal });
  signal.addEventListener("abort", () => {
    visibility.disconnect();
    clearPointer();
  }, { once: true });
}

function bindWeatherEffects(toggle, effects, signal) {
  let enabled = true;
  try { enabled = localStorage.getItem(effectKey) !== "off"; } catch { /* Use the default when storage is unavailable. */ }

  function update() {
    toggle.hidden = !effects.some(effect => effect.dataset.theme);
    toggle.setAttribute("aria-pressed", String(enabled));
    effects.forEach(effect => { effect.hidden = !enabled || !effect.dataset.theme; });
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem(effectKey, enabled ? "on" : "off"); } catch { /* Keep this visit's preference. */ }
    update();
  }, { signal });
  return update;
}

function watchForecasts(slugs, signal, render) {
  const lastForecasts = new Map();
  let nextRefresh = 0;
  let loading = false;
  let timer;

  async function refresh() {
    if (loading || signal.aborted || document.hidden) return;
    clearTimeout(timer);
    const wait = nextRefresh - Date.now();
    if (wait > 0) {
      timer = setTimeout(refresh, wait);
      return;
    }
    loading = true;
    try {
      const fresh = await Promise.all(slugs.map(async slug => {
        let weather = null;
        try {
          const response = await fetch(`/api/destination-weather?${new URLSearchParams({ destination: slug })}`, {
            signal: AbortSignal.any?.([signal, AbortSignal.timeout(15_000)]) ?? signal
          });
          if (response.ok) {
            const result = await response.json();
            if (Number.isFinite(result?.temperature) && Number.isFinite(Date.parse(result.time))) weather = result;
          }
        } catch { /* Each destination can fail independently. */ }
        if (signal.aborted) return false;
        if (weather) lastForecasts.set(slug, weather);
        const previous = lastForecasts.get(slug);
        const usable = Math.abs(Date.now() - Date.parse(previous?.time)) < lastEstimateAge;
        render(slug, weather ?? (usable ? { ...previous, stale: true } : null));
        return Boolean(weather && !weather.stale);
      }));
      nextRefresh = Date.now() + (fresh.every(Boolean) ? refreshDelay : retryDelay);
    } finally {
      loading = false;
      if (!signal.aborted && !document.hidden) timer = setTimeout(refresh, Math.max(retryDelay, nextRefresh - Date.now()));
    }
  }

  document.addEventListener("visibilitychange", refresh, { signal });
  signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  refresh();
}

function renderReading(reading, weather) {
  if (!weather) {
    reading.textContent = "Weather temporarily unavailable";
    return;
  }
  const temperature = document.createElement("strong");
  temperature.textContent = `${numbers.format(weather.temperature)} °C`;
  const condition = document.createElement("span");
  condition.textContent = [labelCondition(weather.condition), weather.temperature < 0 && "Below freezing", weather.stale && "Cached estimate"].filter(Boolean).join(" · ");
  if (reading.textContent !== temperature.textContent + condition.textContent) reading.replaceChildren(temperature, condition);
}

function windReading(weather) {
  if (!Number.isFinite(weather.windSpeed)) return "";
  const direction = weather.windSpeed > 0 && Number.isFinite(weather.windDirection)
    ? ` from ${compass[Math.round(weather.windDirection / 45) % compass.length]}` : "";
  return `${numbers.format(weather.windSpeed * 3.6)} km/h${direction}`;
}

function renderMeasurements(details, weather) {
  const measurements = weather ? [
    ["Wind", windReading(weather)],
    ["Humidity", Number.isFinite(weather.humidity) && `${numbers.format(weather.humidity)}%`],
    [`Precipitation · next ${weather.precipitationHours}h`, weather.precipitationHours > 0 && Number.isFinite(weather.precipitation) && `${numbers.format(weather.precipitation)} mm`],
    ["Cloud cover", Number.isFinite(weather.cloudCover) && `${numbers.format(weather.cloudCover)}%`],
    ["Sea-level pressure", Number.isFinite(weather.seaLevelPressure) && `${numbers.format(weather.seaLevelPressure)} hPa`]
  ] : [];
  const rows = [];
  for (const [label, value] of measurements) {
    if (!value) continue;
    const row = document.createElement("div");
    const term = document.createElement("dt");
    term.textContent = label;
    const measurement = document.createElement("dd");
    measurement.textContent = value;
    row.append(term, measurement);
    rows.push(row);
  }
  details.replaceChildren(...rows);
  details.hidden = !rows.length;
}

export function mountDestinationsWeather(root, signal, { animations = true } = {}) {
  const grid = root.querySelector(".region-row");
  if (!grid || signal.aborted) return;
  const cards = new Map();
  for (const link of grid.querySelectorAll(".region-card[href]")) {
    const slug = link.getAttribute("href").match(/(?:#\/destination\/|(?:^|\/)destination-)([\w-]+)(?:\.html)?(?:[?#]|$)/)?.[1];
    const location = bookingDestinations.get(slug);
    if (!location || cards.has(slug)) continue;

    const panel = document.createElement("div");
    panel.className = "destination-weather-preview";
    panel.innerHTML = '<div class="destination-weather-location"></div><div class="destination-weather-reading">Loading weather…</div><p class="destination-weather-wind" hidden></p>';
    panel.querySelector(".destination-weather-location").textContent = location.point;
    link.after(panel);
    cards.set(slug, {
      panel,
      reading: panel.querySelector(".destination-weather-reading"),
      wind: panel.querySelector(".destination-weather-wind"),
      effect: animations ? createWeatherEffect(link, true) : null
    });
  }
  if (!cards.size) return;

  const toolbar = document.createElement("div");
  toolbar.className = "destination-weather-toolbar";
  toolbar.innerHTML = `<p class="destination-weather-source"><strong>Weather estimates</strong> · ${weatherCredit}</p>${weatherToggle}`;
  grid.before(toolbar);
  const updateEffects = animations
    ? bindWeatherEffects(toolbar.querySelector("[data-weather-toggle]"), [...cards.values()].map(card => card.effect), signal)
    : null;

  watchForecasts([...cards.keys()], signal, (slug, weather) => {
    const { reading, wind, effect } = cards.get(slug);
    renderReading(reading, weather);
    const value = weather && windReading(weather);
    wind.textContent = value ? `Wind ${value}` : "";
    wind.hidden = !value;
    if (effect) renderEffect(effect, weather);
    updateEffects?.();
  });

  signal.addEventListener("abort", () => {
    toolbar.remove();
    for (const { panel, effect } of cards.values()) {
      panel.remove();
      effect?.remove();
    }
  }, { once: true });
}

export function mountDestinationWeather(root, slug, signal, { animations = true } = {}) {
  const location = bookingDestinations.get(slug);
  if (!location || signal.aborted) return;
  const card = document.createElement("section");
  card.className = "destination-weather";
  card.setAttribute("aria-label", `Current weather at ${location.point}`);
  card.innerHTML = `
    <div class="destination-weather-heading"><h2>Current weather</h2>${weatherToggle}</div>
    <div class="destination-weather-location"></div>
    <div class="destination-weather-reading" role="status">Loading forecast…</div>
    <dl class="destination-weather-details" hidden></dl>
    <p class="destination-weather-source" hidden><time></time> · ${weatherCredit}</p>`;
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
  const timestamp = source.querySelector("time");
  card.querySelector(".destination-weather-location").textContent = location.point;
  const effect = animations ? createWeatherEffect(document.body) : null;
  const updateEffects = effect ? bindWeatherEffects(card.querySelector("[data-weather-toggle]"), [effect], signal) : null;
  if (effect) bindWeatherPointer(effect, signal);

  watchForecasts([slug], signal, (_, weather) => {
    renderReading(reading, weather);
    renderMeasurements(details, weather);
    source.hidden = !weather;
    if (weather) {
      timestamp.dateTime = weather.time;
      timestamp.textContent = `Estimate for ${indianTime.format(new Date(weather.time))} IST`;
    }
    if (effect) renderEffect(effect, weather);
    updateEffects?.();
  });

  signal.addEventListener("abort", () => {
    effect?.remove();
    (hero ? card : card.parentElement)?.remove();
  }, { once: true });
}
