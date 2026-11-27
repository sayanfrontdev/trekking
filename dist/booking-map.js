import { bookingDestinations } from "./booking-destinations.js";

const localTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const numbers = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 });
const seasons = { "jan-mar": "Jan–Mar", "apr-jun": "Apr–Jun", "oct-dec": "Oct–Dec" };
const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
let googleMapsReady;
let googleMapsAuthFailed = false;

function loadGoogleMaps(key) {
  if (googleMapsAuthFailed) return Promise.reject(new Error("Google Maps authorization failed"));
  if (!googleMapsReady) googleMapsReady = new Promise((resolve, reject) => {
    const callback = "trekkingBookingMapsLoaded";
    const script = document.createElement("script");
    const query = new URLSearchParams({ key, v: "quarterly", loading: "async", callback });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.async = true;
    script.referrerPolicy = "strict-origin-when-cross-origin";

    const fail = () => {
      clearTimeout(timeout);
      script.remove();
      delete window[callback];
      reject(new Error("Google Maps could not load"));
    };
    const timeout = setTimeout(fail, 10_000);
    window[callback] = () => {
      clearTimeout(timeout);
      delete window[callback];
      resolve(window.google.maps);
    };
    window.gm_authFailure = () => {
      googleMapsAuthFailed = true;
      fail();
      window.dispatchEvent(new Event("trekking-google-maps-auth-failed"));
    };
    script.onerror = fail;
    document.head.append(script);
  }).catch(error => {
    googleMapsReady = null;
    throw error;
  });
  return googleMapsReady;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function labelCondition(code) {
  const name = typeof code === "string" ? code.split("_")[0] : "";
  const labels = { clearsky: "Clear", fair: "Mostly clear", partlycloudy: "Partly cloudy", cloudy: "Cloudy", fog: "Fog" };
  if (labels[name]) return labels[name];
  const match = /^(light|heavy)?(rain|sleet|snow)(showers)?(andthunder)?$/.exec(name);
  if (!match) return "";
  const label = [match[1], match[2], match[3], match[4] && "with thunder"].filter(Boolean).join(" ");
  return label[0].toUpperCase() + label.slice(1);
}

function renderWeather(container, weather) {
  const summary = element("div", "", "booking-weather-summary");
  const temperature = element("strong", `${numbers.format(weather.temperature)} °C`);
  const condition = element("span", labelCondition(weather.condition));
  summary.append(temperature, condition);

  const details = element("dl", "", "booking-weather-grid");
  const direction = Number.isFinite(weather.windDirection) ? ` ${compass[Math.round(weather.windDirection / 45) % compass.length]}` : "";
  for (const [label, value, unit] of [
    ["Humidity", weather.humidity, "%"],
    ["Wind", weather.windSpeed * 3.6, ` km/h${direction}`],
    [`Precipitation (${weather.precipitationHours}h)`, weather.precipitation, " mm"],
    ["Cloud cover", weather.cloudCover, "%"],
    ["Sea-level pressure", weather.seaLevelPressure, " hPa"]
  ]) {
    if (!Number.isFinite(value)) continue;
    const item = element("div");
    item.append(element("dt", label), element("dd", `${numbers.format(value)}${unit}`));
    details.append(item);
  }
  const time = element("time", `Estimate for ${localTime.format(new Date(weather.time))} IST`);
  time.dateTime = weather.time;
  container.replaceChildren(summary, details, time);
}

export function mountBookingMap(section, select, tripHref, destinationHref) {
  section.innerHTML = `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
      <h2 class="h3 mb-0" id="booking-map-heading">Explore our destinations</h2>
      <button class="btn btn-sm btn-outline-navy" type="button" data-booking-map-reset hidden>Show all pins</button>
    </div>
    <div class="booking-map-grid">
      <div class="booking-map-area">
        <div class="booking-map-stage">
          <div class="booking-map-canvas" data-booking-map aria-label="Google Maps booking destinations"></div>
          <p class="booking-map-status" data-booking-map-status role="status">Loading Google Maps…</p>
        </div>
        <div class="booking-map-choices" data-booking-places role="group" aria-label="Choose a destination"></div>
      </div>
      <div class="booking-place-details">
        <h3 class="h4 mb-1" data-booking-place-name></h3>
        <p class="booking-place-elevation" data-booking-elevation></p>
        <section data-booking-weather-panel aria-labelledby="booking-weather-heading">
          <h4 class="h6 mb-1" id="booking-weather-heading">Current weather</h4>
          <div data-booking-weather aria-live="polite" aria-atomic="true"></div>
          <p class="booking-weather-source mb-0" title="Creative Commons Attribution 4.0 International, https://creativecommons.org/licenses/by/4.0/">Model estimate from MET Norway · CC BY 4.0</p>
        </section>
        <section class="booking-map-journeys" data-booking-journeys-panel aria-labelledby="booking-journeys-heading">
          <h4 class="h6 mb-2" id="booking-journeys-heading">Journeys here</h4>
          <ul class="booking-map-journey-list" data-booking-journeys></ul>
          <a class="booking-map-destination-link" data-booking-destination-link>Explore destination</a>
        </section>
      </div>
    </div>`;

  const field = name => section.querySelector(`[data-booking-${name}]`);
  const choices = field("places");
  const weather = field("weather");
  const journeyList = field("journeys");
  const placeName = field("place-name");
  const elevation = field("elevation");
  const destinationLink = field("destination-link");
  const mapStatus = field("map-status");
  const reset = field("map-reset");
  const mapCanvas = field("map");
  const lifecycle = new AbortController();
  const mapsFrame = element("iframe", "", "booking-google-map-frame");
  mapsFrame.referrerPolicy = "strict-origin-when-cross-origin";
  mapsFrame.allowFullscreen = true;
  const markers = new Map();
  let places = [];
  let activePlace = null;
  let weatherRequest;
  let maps;
  let map;
  let useEmbed = false;

  const positionOf = place => ({ lat: place.lat, lng: place.lon });

  function fitPlaces() {
    if (!map || !places.length) return;
    if (places.length === 1) {
      map.setCenter(positionOf(places[0]));
      map.setZoom(9);
      return;
    }
    const bounds = new maps.LatLngBounds();
    places.forEach(place => bounds.extend(positionOf(place)));
    map.fitBounds(bounds, 36);
  }

  function showEmbeddedPlace(place) {
    mapsFrame.hidden = !place;
    if (!place) {
      mapStatus.textContent = "Choose a destination below.";
      mapStatus.hidden = false;
      return;
    }

    const parameters = new URLSearchParams({ origin: "mfe", pb: `!1m3!2m1!1s${place.lat},${place.lon}!6i9` });
    const url = `https://www.google.com/maps/embed?${parameters}`;
    mapsFrame.title = `Google Maps – ${place.title}`;
    if (mapsFrame.src === url) {
      mapStatus.hidden = true;
      return;
    }
    mapStatus.textContent = "Loading Google Maps…";
    mapStatus.hidden = false;
    mapsFrame.src = url;
  }

  function clearPins() {
    markers.forEach(({ overlay }) => overlay.setMap(null));
    markers.clear();
  }

  function useGoogleEmbed() {
    if (useEmbed || lifecycle.signal.aborted) return;
    clearPins();
    if (map) maps.event.clearInstanceListeners(map);
    map = null;
    useEmbed = true;
    reset.hidden = true;
    mapCanvas.replaceChildren(mapsFrame);
    showEmbeddedPlace(activePlace);
  }

  function showWeather(place) {
    weatherRequest?.abort();
    if (!place) return;
    const request = new AbortController();
    weatherRequest = request;
    weather.textContent = `Loading weather for ${place.point}…`;
    fetch(`/api/destination-weather?destination=${encodeURIComponent(place.slug)}`, { signal: request.signal })
      .then(response => {
        if (!response.ok) throw new Error("Weather request failed");
        return response.json();
      })
      .then(result => {
        if (!request.signal.aborted) renderWeather(weather, result);
      })
      .catch(() => {
        if (request.signal.aborted) return;
        const retry = element("button", "Retry", "btn btn-sm btn-outline-navy");
        retry.type = "button";
        retry.addEventListener("click", () => showWeather(place));
        weather.replaceChildren(element("p", "Current weather is temporarily unavailable.", "mb-2"), retry);
      });
  }

  function syncSelection(focusMap = false, requestedSlug = activePlace?.slug) {
    const selectedTrip = select.value;
    const matchesTrip = place => place.journeys.some(trip => trip.slug === selectedTrip);
    const place = places.find(candidate => candidate.slug === requestedSlug && matchesTrip(candidate))
      || places.find(matchesTrip) || null;
    const previousSlug = activePlace?.slug;
    activePlace = place;
    const slug = place?.slug;
    placeName.textContent = place?.title || "Destination details unavailable";
    elevation.replaceChildren();
    journeyList.replaceChildren();
    field("weather-panel").hidden = field("journeys-panel").hidden = !place;
    for (const button of choices.children) button.setAttribute("aria-pressed", String(button.value === slug));
    markers.forEach(({ pin }, markerSlug) => pin.setAttribute("aria-pressed", String(markerSlug === slug)));
    if (previousSlug !== slug) {
      showWeather(place);
      if (useEmbed) showEmbeddedPlace(place);
    }
    if (!place) return;
    if (focusMap && map) {
      map.setCenter(positionOf(place));
      map.setZoom(9);
    }

    elevation.textContent = `${place.point} · ${numbers.format(place.elevation)} m above sea level`;
    for (const journey of place.journeys) {
      const item = element("li");
      const button = element("button", journey.title, "booking-map-journey-button");
      button.type = "button";
      button.value = journey.slug;
      button.setAttribute("aria-pressed", String(journey.slug === selectedTrip));
      const meta = [journey.category, journey.level, ...(journey.seasons ?? []).map(season => seasons[season])].filter(Boolean);
      const link = element("a", "Trip details", "booking-map-journey-link");
      link.href = tripHref(journey.slug);
      link.setAttribute("aria-label", `Trip details for ${journey.title}`);
      item.append(button, element("p", meta.join(" · "), "booking-map-journey-meta"));
      if (journey.description) item.append(element("p", journey.description, "booking-map-journey-description"));
      item.append(link);
      journeyList.append(item);
    }
    destinationLink.href = destinationHref(slug);
  }

  function selectPlace(slug) {
    const place = places.find(item => item.slug === slug);
    if (!place) return;
    if (!place.journeys.some(trip => trip.slug === select.value)) select.value = place.journeys[0].slug;
    syncSelection(true, slug);
  }

  function updatePins() {
    if (!map) return;
    clearPins();
    places.forEach(place => {
      const pin = element("button", "", "booking-map-pin");
      pin.type = "button";
      pin.title = place.title;
      pin.setAttribute("aria-label", place.title);
      pin.setAttribute("aria-pressed", String(place.slug === activePlace?.slug));
      pin.addEventListener("click", () => selectPlace(place.slug));

      const position = new maps.LatLng(positionOf(place));
      const overlay = new maps.OverlayView();
      overlay.onAdd = () => {
        overlay.getPanes().overlayMouseTarget.append(pin);
        maps.OverlayView.preventMapHitsAndGesturesFrom(pin);
      };
      overlay.draw = () => {
        const pixel = overlay.getProjection().fromLatLngToDivPixel(position);
        if (!pixel) return;
        pin.style.left = `${pixel.x}px`;
        pin.style.top = `${pixel.y}px`;
      };
      overlay.onRemove = () => pin.remove();
      overlay.setMap(map);
      markers.set(place.slug, { overlay, pin });
    });
    reset.hidden = !places.length;
    fitPlaces();
  }

  function update(trips, destinations) {
    places = destinations.flatMap(destination => {
      const point = bookingDestinations.get(destination.slug);
      if (!point) return [];
      const journeys = trips.filter(trip => trip.destinations?.includes(destination.slug));
      return journeys.length ? [{ ...destination, ...point, journeys }] : [];
    });
    choices.replaceChildren(...places.map(place => {
      const button = element("button", place.title, "btn btn-sm btn-outline-navy booking-map-choice");
      button.type = "button";
      button.value = place.slug;
      return button;
    }));
    section.hidden = !places.length;
    updatePins();
    syncSelection();
  }

  const onTripChange = () => syncSelection(true);
  select.addEventListener("change", onTripChange);
  choices.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) selectPlace(button.value);
  });
  journeyList.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    select.value = button.value;
    journeyList.querySelectorAll("button").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  });
  reset.addEventListener("click", fitPlaces);
  mapsFrame.addEventListener("load", () => { if (!mapsFrame.hidden) mapStatus.hidden = true; });
  window.addEventListener("trekking-google-maps-auth-failed", useGoogleEmbed, { signal: lifecycle.signal });

  async function startMap() {
    try {
      const signal = AbortSignal.any([lifecycle.signal, AbortSignal.timeout(4_000)]);
      const response = await fetch("/api/booking-map-config", { signal });
      if (!response.ok) throw new Error("Maps configuration unavailable");
      const { key } = await response.json();
      if (!key) return useGoogleEmbed();
      maps = await loadGoogleMaps(key);
      if (lifecycle.signal.aborted || !section.isConnected || useEmbed) return;
      map = new maps.Map(mapCanvas, {
        center: { lat: 30.5, lng: 81.5 },
        zoom: 4,
        gestureHandling: "cooperative",
        mapTypeControl: false,
        streetViewControl: false,
        clickableIcons: false,
        styles: ["poi", "transit"].map(featureType => ({ featureType, stylers: [{ visibility: "off" }] }))
      });
      map.addListener("tilesloaded", () => { mapStatus.hidden = true; });
      updatePins();
    } catch {
      useGoogleEmbed();
    }
  }
  startMap();

  return {
    update,
    destroy() {
      lifecycle.abort();
      select.removeEventListener("change", onTripChange);
      weatherRequest?.abort();
      clearPins();
      if (map) maps.event.clearInstanceListeners(map);
    }
  };
}
