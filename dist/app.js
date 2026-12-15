const siteFeatures = {"DESTINATIONS":true,"DESTINATION_HOTELS":true,"DESTINATION_WEATHER":true,"WEATHER_ANIMATIONS":true,"TOUR_PACKAGES":true,"TREKKING":true,"WEEKEND_TRIPS":true,"UPCOMING_DEPARTURES":true,"TRIP_SEARCH":true,"TRIP_FILTERS":true,"JOURNAL":true,"JOURNAL_FILTERS":true,"ABOUT_PAGE":true,"FAQ_PAGE":false,"REVIEWS":true,"GALLERY":true,"GALLERY_VIEWER":true,"GALLERY_REACTIONS":true,"COMMUNITY_PHOTOS":true,"COMMUNITY_UPLOADS":true,"BOOKING_REQUESTS":true,"BOOKING_MAP":true,"BOOKING_STATUS":true,"DEPOSIT_PAYMENTS":true,"TRIP_PLANNER":true,"JOURNEY_ENQUIRIES":true,"CONTACT_FORM":true,"NEWSLETTER":true,"AI_TRIP_GUIDE":true,"ACCOUNTS":true,"AUTO_SIGN_IN_PROMPT":true,"GOOGLE_SIGN_IN":true,"APPLE_SIGN_IN":true,"PASSWORD_SIGN_IN":true,"PASSWORD_RESET":true,"PROFILE_PHOTOS":true,"EMAIL_CHANGES":true,"ACCOUNT_HISTORY":true,"DECISION_NOTIFICATIONS":true,"DECISION_EMAILS":true,"NOTIFICATION_SOUND":true,"SUPPORT_CHAT":true,"SUPPORT_CHAT_LAUNCHER":true,"CHAT_ATTACHMENTS":true,"CHAT_EDIT":true,"CHAT_DELETE":true,"CHAT_READ_RECEIPTS":true,"CHAT_AVATARS":true,"LIVE_UPDATES":true,"ADMIN_PANEL":true,"ADMIN_SUBMISSIONS":true,"ADMIN_ACCOUNTS":true,"ADMIN_PHOTO_REVIEW":true,"ADMIN_PAGE_EDITOR":true,"STORED_PAGE_CONTENT":true,"REMOTE_SITE_CONTENT":true,"OFFER_BANNER":true,"OFFER_COUPON_COPY":true,"OFFER_ANIMATIONS":true,"AI_OFFER_THEMES":true,"TRAVEL_NOTICE":true,"HOME_HERO_ROTATION":true,"HOME_STORY_FILM":true,"HOME_STAT_ANIMATION":true,"MOBILE_APP_LAYOUT":true,"COLOR_MODE":true,"ACCENT_COLORS":true,"SECTION_NAVIGATION":true,"BACK_TO_TOP":true,"COOKIE_SETTINGS":true,"INSPECT_SHORTCUT_RESTRICTIONS":true,"RECAPTCHA":false};
const bundledMedia = new Set(["images/cinematic-video-poster.jpg","images/cinematic-video-poster.webp","images/cinematic-video.mp4","images/darjeeling-kanchenjunga.jpg","images/darjeeling-tea-garden.jpg","images/darjeeling-teascape.jpg","images/favicon.svg","images/gear-altitude-vest.webp","images/gear-basecamp-two.webp","images/gear-campfire-mug.webp","images/gear-cloudbreak-shell.webp","images/gear-daybreak-25.webp","images/gear-dryline-set.webp","images/gear-dusk-headlamp.webp","images/gear-ember-puffer.webp","images/gear-expedition-60.webp","images/gear-frostline-gloves.webp","images/gear-glacier-mid.webp","images/gear-hero.webp","images/gear-kids-little-ridge-pack.webp","images/gear-kids-summit-fleece.webp","images/gear-meadow-fleece.webp","images/gear-mens-pine-fleece.webp","images/gear-mens-slate-trek-pants.webp","images/gear-merino-crew.webp","images/gear-nightfall-bag.webp","images/gear-rapid-dry-towel.webp","images/gear-rest-ridge-mat.webp","images/gear-ridge-sun-cap.webp","images/gear-ridgeline-45.webp","images/gear-spring-steel-bottle.webp","images/gear-stride-carbon.webp","images/gear-summit-hiker.webp","images/gear-switchback-poles.webp","images/gear-trail-care-pouch.webp","images/gear-valley-low.webp","images/gear-womens-berry-trail-shell.webp","images/gear-womens-sage-trail-top.webp","images/himachal-barshaini.jpg","images/himachal-baspa-valley.jpg","images/himachal-key-monastery.jpg","images/himachal-manali-mountains.jpg","images/himachal-spiti-river.jpg","images/kashmir-baisaran.jpg","images/kashmir-dal-lake.jpg","images/kashmir-pahalgam-trail.jpg","images/logo-dark.svg","images/logo.svg","images/profile-aditi.svg","images/profile-nima.svg","images/profile-rohan.svg","images/sandakphu-ridge-hero.webp","images/sandakphu-ridge.jpg","images/sandakphu-snow.jpg","images/sandakphu-tonglu-hut.jpg","images/sikkim-enchey-monastery.jpg","images/sikkim-rumtek-monastery.jpg","images/sikkim-tsomgo-mist.jpg","images/sikkim-tsomgo.jpg","images/weather-cloud.webp"]);
const featureOn = (...names) => names.every(name => siteFeatures[name] !== false);

function createPageStorage(name) {
  const fallback = new Map();
  return {
    getItem(key) {
      if (fallback.has(key)) return fallback.get(key);
      try { return window[name].getItem(key); } catch { return null; }
    },
    setItem(key, value) {
      try {
        window[name].setItem(key, value);
        fallback.delete(key);
      } catch {
        fallback.set(key, value);
      }
    },
    removeItem(key) {
      try {
        window[name].removeItem(key);
        fallback.delete(key);
      } catch {
        fallback.set(key, null);
      }
    }
  };
}

const sitePreferences = createPageStorage("localStorage");
const siteSession = createPageStorage("sessionStorage");

function parseUrl(value, base) {
  try { return new URL(value, base); } catch { return null; }
}

const pageFeatures = {
  about: ["ABOUT_PAGE"],
  destinations: ["DESTINATIONS"],
  destination: ["DESTINATIONS"],
  hotels: ["DESTINATIONS", "DESTINATION_HOTELS"],
  packages: ["TOUR_PACKAGES"],
  trip: ["TOUR_PACKAGES"],
  "trip-detail": ["TOUR_PACKAGES"],
  trekking: ["TREKKING"],
  "weekend-trips": ["WEEKEND_TRIPS"],
  departures: ["UPCOMING_DEPARTURES"],
  "trip-results": ["TRIP_SEARCH"],
  blog: ["JOURNAL"],
  reviews: ["REVIEWS"],
  faq: ["FAQ_PAGE"],
  gallery: ["GALLERY"],
  "community-photos": ["ACCOUNTS", "COMMUNITY_PHOTOS"],
  booking: ["ACCOUNTS", "BOOKING_REQUESTS"],
  confirmation: ["BOOKING_STATUS"],
  payment: ["BOOKING_STATUS"],
  "payment-success": ["BOOKING_STATUS", "DEPOSIT_PAYMENTS"],
  "payment-failed": ["BOOKING_STATUS", "DEPOSIT_PAYMENTS"],
  planner: ["TRIP_PLANNER"],
  "journey-enquiry": ["JOURNEY_ENQUIRIES"],
  "support-chat": ["ACCOUNTS", "SUPPORT_CHAT"],
  "reset-password": ["ACCOUNTS", "PASSWORD_SIGN_IN", "PASSWORD_RESET"],
  admin: ["ACCOUNTS", "ADMIN_PANEL"]
};
const pageFeatureOn = route => featureOn(...(pageFeatures[route.split("/")[0]] || []));

function hideInactiveFeatures(root) {
  const controls = [
    ["TRAVEL_NOTICE", ".announcement-bar"],
    ["ACCOUNTS", "[data-open-auth]"],
    ["AI_TRIP_GUIDE", "[data-open-trip-guide], [data-ai-prompt], [data-trip-guide-form], .trip-guide-prompts"],
    ["TRIP_SEARCH", ".hero-search-wrap"],
    ["TRIP_FILTERS", "[data-trip-filter], #tripSort"],
    ["JOURNAL_FILTERS", "#articleSearch, [data-article-filter], [data-category-jump]"],
    ["DESTINATIONS", ".home-destinations"],
    ["CONTACT_FORM", "form[data-message]:has(#contactName)"],
    ["NEWSLETTER", ".newsletter-box, .newsletter-form, .sidebar-card:has(.newsletter-form)"],
    ["COMMUNITY_UPLOADS", ".community-photo-upload"],
    ["ACCOUNT_HISTORY", ".auth-account-requests"],
    ["PROFILE_PHOTOS", "[data-edit-profile-photo], [data-remove-profile-photo]"],
    ["EMAIL_CHANGES", "[data-edit-email]"],
    ["PASSWORD_SIGN_IN", "#authLoginPanel, #authSignupTab, .auth-divider, [data-auth-password-setup]"],
    ["GOOGLE_SIGN_IN", "#authSignupTab"],
    ["PASSWORD_RESET", "[data-auth-forgot]"],
    ["COLOR_MODE", ".theme-toggle"],
    ["ACCENT_COLORS", ".theme-color-control"],
    ["HOME_STORY_FILM", ".home-hero .hero-buttons .btn-quiet"],
    ["BACK_TO_TOP", ".back-to-top, [data-back-top]"],
    ["COOKIE_SETTINGS", "#cookiePreferences, [data-open-cookie-settings]"]
  ];
  for (const [flag, selector] of controls) {
    if (!featureOn(flag)) root.querySelectorAll(selector).forEach(element => { element.dataset.featureOff = ""; });
  }
  const disabledPaths = Object.keys(pageFeatures).filter(route => !pageFeatureOn(route)).map(pageFile);
  const disabledPathSet = new Set(disabledPaths);
  const disabledDestinations = !pageFeatureOn("destination");
  const disabledHotels = !pageFeatureOn("hotels");
  const disabledTours = !pageFeatureOn("trip");
  if (!disabledPathSet.size) return;
  for (const link of root.querySelectorAll("a[href]")) {
    const url = parseUrl(link.href, location.href);
    if (url?.origin !== location.origin) continue;
    const path = url.pathname.replace(/\/(?:index\.html)?$/, "").replace(/\.html$/i, "") || "/";
    if (disabledPathSet.has(path) || (disabledDestinations && path.startsWith("/destination-"))
        || (disabledHotels && path.startsWith("/hotels-")) || (disabledTours && path.startsWith("/tour-"))) {
      link.dataset.featureOff = "";
    }
  }
}

const RECAPTCHA_SITE_KEY = "6Lc2YiAuAAAAAPuWTAV2cNIWnLJoKAiFP2heoayo";
const RECAPTCHA_ENABLED = siteFeatures.RECAPTCHA === true;
const   bookingEmail = "trekking.india.booking@gmail.com";
const bookingMailto = `mailto:${bookingEmail}`;
const bookingEmailLink = `<a class="booking-email-link" href="${bookingMailto}">${bookingEmail}</a>`;
let communityPhotosAuthListener = null;
let recaptchaApiPromise;
let activeRecaptchaToken = "";
const cmsPages = [
  ["home", "Home page", "index.html"], ["about", "About", "about.html"], ["blog", "Journal", "blog.html"], ["blog/article", "Journal article", "blog-how-to-prepare.html"],
  ["booking", "Booking", "booking-details.html"], ["community-photos", "traveled photos", "community-photos.html"],
  ["contact", "Contact", "contact.html"], ["destination/darjeeling", "Darjeeling destination", "destination-darjeeling.html"], ["destination/himachal", "Himachal destination", "destination-himachal.html"],
  ["destination/kashmir", "Kashmir destination", "destination-kashmir.html"], ["destination/sandakphu", "Sandakphu destination", "destination-sandakphu.html"], ["destination/sikkim", "Sikkim destination", "destination-sikkim.html"],
  ["destinations", "Destinations", "destinations.html"], ["departures", "Upcoming departures", "upcoming-departures.html"], ["faq", "FAQ", "faq.html"], ["gallery", "Gallery", "gallery.html"],
  ["legal/cancellation", "Cancellation policy", "cancellation-refund-policy.html"], ["legal/cookies", "Cookie policy", "cookie-policy.html"], ["legal/privacy", "Privacy policy", "privacy-policy.html"],
  ["legal/terms", "Terms and conditions", "terms-conditions.html"], ["legal/disclaimer", "Travel disclaimer", "travel-disclaimer.html"], ["payment-failed", "Payment failed", "payment-failed.html"],
  ["payment-success", "Payment success", "payment-success.html"], ["packages", "Tour packages", "tour-packages.html"], ["planner", "Trip planner", "trip-planner.html"], ["reset-password", "Password reset", "reset-password.html"],
  ["reviews", "Customer reviews", "customer-reviews.html"], ["trip/darjeeling", "Darjeeling tour", "tour-darjeeling.html"],
  ["trip/himachal", "Himachal tour", "tour-himachal.html"], ["trip/kashmir", "Kashmir tour", "tour-kashmir.html"], ["trip/sandakphu", "Sandakphu tour", "tour-sandakphu.html"],
  ["trip/sikkim", "Sikkim tour", "tour-sikkim.html"], ["trip/weekend", "Weekend tour", "tour-weekend.html"], ["trekking", "Trekking", "trekking.html"], ["site-footer", "Shared site footer", "index.html"],
  ["weekend-trips", "Weekend trips", "weekend-trips.html"]
].filter((page, index, pages) => pages.findIndex(candidate => candidate[0] === page[0]) === index);
const sitePageOverrides = new Map();
const sitePageRequests = new Set();
let pageSanitizer;

async function sanitizePageHtml(html) {
  if (typeof html !== "string") return null;
  pageSanitizer ||= import("/vendor/dompurify/purify.es.mjs").then(module => module.default);
  const sanitizer = await pageSanitizer;
  if (!sanitizer.isSupported) throw new Error("This browser could not safely load the saved content.");
  const content = sanitizer.sanitize(html, {
    USE_PROFILES: { html: true, svg: true },
    FORBID_TAGS: ["base", "embed", "iframe", "link", "meta", "object", "style", "template"],
    FORBID_ATTR: ["action", "formaction", "formtarget", "ping", "srcdoc"],
    ADD_ATTR: ["fetchpriority", "referrerpolicy", "target"],
    RETURN_DOM_FRAGMENT: true
  });
  applyStoredSiteAssets(content, { absolute: false });
  const template = document.createElement("template");
  template.content.append(content);
  return template.innerHTML;
}

function isPageEditorUrl(value, protocols) {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim(), location.href);
    return !url.username && !url.password && protocols.includes(url.protocol);
  } catch {
    return false;
  }
}

function isCurrentSitePageOverride(key, html) {
  if (typeof html !== "string") return false;
  if (key === "home") return html.includes('class="home-hero-slider"') && html.includes('class="home-destination-grid"');
  if (key === "gallery") return html.includes("data-gallery-layout");
  return true;
}

const recaptchaRenderPromises = new WeakMap();
function loadRecaptchaApi() {
  if (!recaptchaApiPromise) recaptchaApiPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/enterprise.js?render=explicit"; script.async = true; script.defer = true;
    script.onload = () => window.grecaptcha.enterprise.ready(() => resolve(window.grecaptcha.enterprise));
    script.onerror = () => reject(new Error("reCAPTCHA could not load. Check your connection and try again."));
    document.head.append(script);
  });
  return recaptchaApiPromise;
}
const captchaFormSelector = 'form[data-auth-panel],#authChangeEmail,#plannerForm,#bookingForm,#journeyEnquiryForm,form[data-message],form[data-ai-chat-form],#passwordResetForm';
function mountRecaptchas(root = document) {
  if (!RECAPTCHA_ENABLED) return;
  root.querySelectorAll?.(captchaFormSelector).forEach(form => {
    if (form.querySelector("[data-recaptcha-widget]")) return;
    const widget = document.createElement("div"); widget.className = "recaptcha-widget"; widget.dataset.recaptchaWidget = "";
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) { submitButton.disabled = true; submitButton.before(widget); }
    const formStatus = form.querySelector(".form-hint");
    const initialFormStatus = formStatus?.textContent || "";
    const hint = document.createElement("small");
    hint.className = "recaptcha-hint";
    hint.textContent = "Complete the security check to enable this form.";
    widget.after(hint);
    const renderPromise = loadRecaptchaApi().then(api => {
      if (widget.isConnected) widget.dataset.recaptchaId = api.render(widget, {
        sitekey: RECAPTCHA_SITE_KEY,
        theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
        size: window.matchMedia("(max-width: 360px)").matches ? "compact" : "normal",
        callback: token => {
          widget.dataset.recaptchaResponse = token;
          if (submitButton) submitButton.disabled = false;
          hint.textContent = "Check complete. You can submit the form.";
          const status = form.closest(".auth-dialog")?.querySelector(".auth-form-status") || form.querySelector("[aria-live='polite']");
          if (status?.textContent.includes("I'm not a robot")) status.textContent = "Check complete. Submit the form to continue.";
          if (formStatus?.textContent.includes("I'm not a robot")) formStatus.textContent = initialFormStatus;
          const toastText = document.querySelector("#siteToast .toast-body span");
          if (toastText?.textContent.includes("I'm not a robot")) {
            const toast = document.querySelector("#siteToast");
            window.bootstrap?.Toast?.getInstance(toast)?.hide();
            toastText.textContent = "Check complete. Submit the form to continue.";
          }
        },
        "expired-callback": () => {
          delete widget.dataset.recaptchaResponse;
          if (submitButton) submitButton.disabled = true;
          hint.textContent = "The check expired. Please verify again before submitting.";
        }
      });
    }).catch(() => {
      widget.textContent = "reCAPTCHA could not load. Check the allowed domain and key type, then refresh.";
      hint.textContent = "The form is unavailable until reCAPTCHA loads.";
    });
    recaptchaRenderPromises.set(widget, renderPromise);
  });
}
new MutationObserver(() => mountRecaptchas()).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener("submit", async event => {
  const form = event.target;
  if (!RECAPTCHA_ENABLED || !(form instanceof HTMLFormElement) || !form.matches(captchaFormSelector) || form.dataset.recaptchaReady === "true") return;
  event.preventDefault();
  try {
    mountRecaptchas(document);
    const api = await loadRecaptchaApi();
    const widget = form.querySelector("[data-recaptcha-widget]");
    if (!widget) throw new Error("The reCAPTCHA checkbox could not be displayed. Refresh the page and try again.");
    await recaptchaRenderPromises.get(widget);
    if (!widget.dataset.recaptchaId) throw new Error("The reCAPTCHA checkbox could not load. Check the allowed domain and key type, then refresh.");
    const token = widget?.dataset.recaptchaResponse || (widget?.dataset.recaptchaId ? api.getResponse(Number(widget.dataset.recaptchaId)) : "");
    if (!token) {
      widget.scrollIntoView({ behavior: "smooth", block: "center" });
      throw new Error("Please check the I'm not a robot box shown above the submit button, then submit again.");
    }
    activeRecaptchaToken = token;
    form.dataset.recaptchaReady = "true";
    form.requestSubmit(event.submitter);
    delete form.dataset.recaptchaReady;
    activeRecaptchaToken = "";
    api.reset(Number(widget.dataset.recaptchaId));
    delete widget.dataset.recaptchaResponse;
  } catch (error) {
    const status = form.closest(".auth-dialog")?.querySelector(".auth-form-status") || form.querySelector("[aria-live='polite']");
    if (status) status.textContent = error.message;
    else if (typeof showToast === "function") showToast(error.message, "error");
    else window.alert(error.message);
  }
}, true);
mountRecaptchas();

let profilePortraits = {
  "photo-1534528741775-53994a69daeb": "images/profile-aditi.svg",
  "photo-1500648767791-00dcc994a43e": "images/profile-rohan.svg",
  "photo-1531123897727-8f129e1688ce": "images/profile-nima.svg"
};
let localPhotos = {
  "photo-1464822759023-fed622ff2c3b": "images/sandakphu-ridge.jpg",
  "photo-1454496522488-7a8e488e8606": "images/sandakphu-snow.jpg",
  "photo-1551632811-561732d1e306": "images/sandakphu-tonglu-hut.jpg",
  "photo-1500530855697-b586d89ba3ee": "images/darjeeling-teascape.jpg",
  "photo-1470252649378-9c29740c9fa8": "images/darjeeling-tea-garden.jpg",
  "photo-1511497584788-876760111969": "images/darjeeling-kanchenjunga.jpg",
  "photo-1470770841072-f978cf4d019e": "images/sikkim-tsomgo.jpg",
  "photo-1482938289607-e9573fc25ebb": "images/sikkim-tsomgo-mist.jpg",
  "photo-1448375240586-882707db888b": "images/sikkim-enchey-monastery.jpg",
  "photo-1516026672322-bc52d61a55d5": "images/sikkim-rumtek-monastery.jpg",
  "photo-1464278533981-50106e6176b1": "images/kashmir-dal-lake.jpg",
  "photo-1500534623283-312aade485b7": "images/kashmir-baisaran.jpg",
  "photo-1501785888041-af3ef285b470": "images/kashmir-pahalgam-trail.jpg",
  "photo-1472396961693-142e6e269027": "images/himachal-baspa-valley.jpg",
  "photo-1441974231531-c6227db76b6e": "images/himachal-barshaini.jpg",
  "photo-1473448912268-2022ce9509d8": "images/himachal-manali-mountains.jpg",
  "photo-1519681393784-d120267933ba": "images/himachal-key-monastery.jpg",
  "photo-1470071459604-3b5ec3a7fe05": "images/himachal-spiti-river.jpg",
  "photo-1433086966358-54859d0ed716": "images/sikkim-tsomgo-mist.jpg",
  "photo-1486870591958-9b9d0d1dda99": "images/sandakphu-ridge.jpg",
  "photo-1500534314209-a25ddb2bd429": "images/darjeeling-tea-garden.jpg",
  "photo-1523712999610-f77fbcfc3843": "images/sikkim-rumtek-monastery.jpg",
  "photo-1483728642387-6c3bdd6c93e5": "images/himachal-manali-mountains.jpg",
  "photo-1494783367193-149034c05e8f": "images/sandakphu-snow.jpg",
  "photo-1510798831971-661eb04b3739": "images/himachal-key-monastery.jpg"
};
let siteAssetUrls = {};
const siteContentApiBase = "";
const siteImagePath = /^\/(?:images|api\/site-assets)\/([a-z0-9][a-z0-9_.-]*\.(?:avif|gif|ico|jpe?g|png|svg|webp))$/i;
const isSiteAssetOrigin = url => url && (url.origin === location.origin ||
  /^trekking(?:-content-api)?\.trekking-india\.workers\.dev$/.test(url.hostname));

function resolveSiteAsset(source, { absolute = true } = {}) {
  if (!source) return source;
  const url = parseUrl(source, `${location.origin}/`);
  const image = isSiteAssetOrigin(url) && siteImagePath.exec(url.pathname);
  if (!image) return Object.hasOwn(siteAssetUrls, source) ? siteAssetUrls[source] : source;
  const mapped = siteAssetUrls[`images/${image[1]}`];
  const mappedUrl = mapped && parseUrl(mapped, `${location.origin}/`);
  if (mappedUrl?.protocol === "https:" && !isSiteAssetOrigin(mappedUrl)) return mappedUrl.href;
  const path = `/api/site-assets/${image[1]}${url.search}${url.hash}`;
  return absolute ? location.origin + path : path;
}
const photo = id => resolveSiteAsset(profilePortraits[id] || (id.startsWith("images/") ? id : localPhotos[id] || "images/sandakphu-ridge.jpg"));
let trips = [
  { slug: "sandakphu", title: "Sandakphu: the trail above the clouds", category: "Trekking", region: "West Bengal", destinations: ["sandakphu"], seasons: ["oct-dec", "jan-mar"], styles: ["Trekking"], level: "Moderate", image: "images/sandakphu-ridge.jpg", description: "Trace the high ridge above Singalila, with long views toward the Himalayan range and quiet stops in mountain settlements.", badge: "High ridge" },
  { slug: "sandakphu-village-trail", title: "Singalila ridge and quiet villages", category: "Trekking", region: "West Bengal", destinations: ["sandakphu"], seasons: ["oct-dec", "jan-mar"], styles: ["Trekking"], level: "Easy", image: "images/sandakphu-tonglu-hut.jpg", description: "Take a gentler route through forest paths and ridge-top settlements near Sandakphu, with time to pause between walks.", badge: "Gentle pace" },
  { slug: "sikkim", title: "Sikkim, slowly", category: "Culture & nature", region: "Sikkim", destinations: ["sikkim"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Culture & nature"], level: "Easy", image: "images/sikkim-enchey-monastery.jpg", description: "Explore monastery courtyards, mountain villages, and the quieter roads of the eastern Himalayas.", badge: "Monastery routes" },
  { slug: "sikkim-village-walk", title: "Sikkim village walks and monastery stays", category: "Culture & nature", region: "Sikkim", destinations: ["sikkim"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Culture & nature"], level: "Moderate", image: "images/sikkim-rumtek-monastery.jpg", description: "Build a journey around village trails, local food, and time to learn about the region's living traditions.", badge: "Village routes" },
  { slug: "darjeeling", title: "Tea trails & Darjeeling mornings", category: "Weekend escape", region: "Darjeeling", destinations: ["darjeeling"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Weekend escape"], level: "Easy", image: "images/darjeeling-teascape.jpg", description: "Walk among tea gardens, explore old hill-town lanes, and make room for an unhurried morning.", badge: "Tea garden walk" },
  { slug: "darjeeling-tea-country", title: "Darjeeling tea country by foot", category: "Weekend escape", region: "Darjeeling", destinations: ["darjeeling"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Weekend escape"], level: "Moderate", image: "images/darjeeling-tea-garden.jpg", description: "Follow paths through tea country and hillside lanes, with time to meet local growers and hosts along the way.", badge: "Tea garden walk" },
  { slug: "kashmir", title: "Kashmir, the great outdoors", category: "Nature escape", region: "Kashmir", destinations: ["kashmir"], seasons: ["apr-jun"], styles: ["Culture & nature"], level: "Easy", image: "images/kashmir-dal-lake.jpg", description: "Spend time beside clear lakes and open meadows, and take the valley at a pace that leaves room for local encounters.", badge: "Valley landscape" },
  { slug: "kashmir-meadows", title: "Kashmir meadow and lake escape", category: "Nature escape", region: "Kashmir", destinations: ["kashmir"], seasons: ["apr-jun", "oct-dec"], styles: ["Culture & nature"], level: "Moderate", image: "images/kashmir-baisaran.jpg", description: "Pair lakeside pauses with walks through the valley's changing landscapes and seasonal meadows.", badge: "Lakes & meadows" },
  { slug: "himachal", title: "Himachal beyond the postcards", category: "Mountain journey", region: "Himachal Pradesh", destinations: ["himachal"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Trekking"], level: "Moderate", image: "images/himachal-baspa-valley.jpg", description: "Take the scenic way through pine forests, rivers, and mountain hamlets, with stops shaped around the route and conditions.", badge: "Pine forest route" },
  { slug: "himachal-forest-paths", title: "Pine forest paths of Himachal", category: "Mountain journey", region: "Himachal Pradesh", destinations: ["himachal"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Trekking"], level: "Easy", image: "images/himachal-barshaini.jpg", description: "Start with a relaxed mountain walk through pine woods and riverside villages, with room to find your own rhythm.", badge: "Forest walk" },
  { slug: "weekend", title: "A little further into the hills", category: "Weekend escape", region: "North Bengal", destinations: ["darjeeling"], seasons: ["oct-dec", "jan-mar", "apr-jun"], styles: ["Weekend escape"], level: "Easy", image: "images/darjeeling-kanchenjunga.jpg", description: "Step away from the usual routine for a short hill-country escape built around fresh air, local food, and unhurried time.", badge: "Short escape" }
];
let articles = [
  { title: "How to prepare for your first Himalayan trek", category: "Trail notes", read: "7 min read", author: "TREKKING Journal", image: photo("photo-1519681393784-d120267933ba"), excerpt: "A practical guide to choosing a route, building confidence on local walks, and preparing for changing mountain conditions." },
  { title: "The quiet magic of a Darjeeling dawn", category: "Slow travel", read: "5 min read", author: "TREKKING Journal", image: photo("photo-1511497584788-876760111969"), excerpt: "Explore tea country in the softer hours of the day, when hillside paths and old lanes invite a slower pace." },
  { title: "A local's guide to Sikkim's monastery trails", category: "Culture", read: "6 min read", author: "TREKKING Journal", image: photo("photo-1448375240586-882707db888b"), excerpt: "A thoughtful visitor's guide to approaching monastery paths with curiosity, care, and respect for local customs." },
  { title: "What to pack for a changing mountain forecast", category: "Trail notes", read: "4 min read", author: "TREKKING Journal", image: photo("photo-1470071459604-3b5ec3a7fe05"), excerpt: "Use a flexible layering system, protect essentials from rain, and leave space for the conditions you cannot predict." },
  { title: "Why we travel in smaller groups", category: "Our approach", read: "5 min read", author: "TREKKING Journal", image: photo("photo-1523712999610-f77fbcfc3843"), excerpt: "Smaller groups can make it easier to adapt a day's pace, listen to local guides, and leave room for conversation." },
  { title: "Five beautiful weekends in the hills", category: "Inspiration", read: "6 min read", author: "TREKKING Journal", image: photo("photo-1433086966358-54859d0ed716"), excerpt: "Ideas for a short change of scene, from tea-country walks to quiet forest paths and lakeside pauses." }
];
let destinations = [
  { title: "Sandakphu", sub: "West Bengal · India", image: "images/sandakphu-ridge.jpg", aboutImage: "images/sandakphu-snow.jpg", slug: "sandakphu" },
  { title: "Darjeeling", sub: "West Bengal · India", image: "images/darjeeling-teascape.jpg", aboutImage: "images/darjeeling-kanchenjunga.jpg", slug: "darjeeling" },
  { title: "Sikkim", sub: "Eastern Himalayas", image: "images/sikkim-tsomgo.jpg", aboutImage: "images/sikkim-enchey-monastery.jpg", slug: "sikkim" },
  { title: "Kashmir", sub: "Northern India", image: "images/kashmir-dal-lake.jpg", aboutImage: "images/kashmir-baisaran.jpg", slug: "kashmir" },
  { title: "Himachal Pradesh", sub: "Western Himalayas", image: "images/himachal-baspa-valley.jpg", aboutImage: "images/himachal-key-monastery.jpg", slug: "himachal" }
];
// Demo examples sourced from Trekking Alps on Trustpilot, not reviews for this India-travel site.
// Keep the demo disclosure visible anywhere these examples are rendered.
let customerReviews = [
  { name: "S. Spence", initials: "SS", image: "images/profile-rohan.svg", rating: 5, summary: "Said the self-guided route and arrangements matched their group’s needs and went smoothly.", journey: "8-day Val Maira self-guided hike", source: "https://www.trustpilot.com/reviews/6ab933c47048e6a70f35957f" },
  { name: "Benedetta", initials: "B", image: "images/profile-aditi.svg", rating: 4.5, summary: "Enjoyed a challenging Gran Paradiso hike, scenic views, welcoming hospitality, and good food in the mountain huts.", journey: "Gran Paradiso four-day hike", source: "https://www.trustpilot.com/reviews/6aa91756a2bd03766f9054d6" },
  { name: "D. Karimi", initials: "DK", image: "images/profile-nima.svg", rating: 4, summary: "Praised the guide, beautiful hike, food, and warm group atmosphere.", journey: "Italian Alps hike", source: "https://www.trustpilot.com/reviews/6aa6d01babd334626046af8c" },
  { name: "Sarah Hickey", initials: "SH", image: "images/profile-aditi.svg", rating: 4.8, summary: "Described a well-planned family trek with balanced routes, dependable transfers, comfortable stays, and thoughtful support.", journey: "Val d’Ayas & Monterosa week-long hut-to-hut trek", source: "https://www.trustpilot.com/reviews/6a82654ac0c6422cf8619d9f" },
  { name: "Cindy Carpenter", initials: "CC", image: "images/profile-rohan.svg", rating: 4.2, summary: "Said a custom Val Maira route fit the group’s requested dates, distance, and elevation, with arrangements running smoothly.", journey: "Five-day Val Maira hike", source: "https://www.trustpilot.com/reviews/6a6f54d3e25b98b2466aef43" },
  { name: "Egle Tiskeviciute", initials: "ET", image: "images/profile-nima.svg", rating: 3.5, summary: "Enjoyed a Susa Valley hut-to-hut trek and highlighted the guide’s care, communication, local stories, and wildlife.", journey: "Four-day Susa Valley Ring Trek", source: "https://www.trustpilot.com/reviews/6a67797f698c7a0ca57ad9bd" }
];
let legalData = {
  privacy: { title: "Privacy policy", intro: "Your trust matters to us. Here's how we handle the information you share when exploring or booking a TREKKING journey.", sections: [
    ["Information we collect", "We may collect contact details and trip preferences that you choose to share through our forms or booking enquiries. Payment information is handled by the payment provider you select; please review that provider's privacy notice."],
    ["Community travel photos", "If you upload a travel photo, we store the image, its optional caption and location, and the account that submitted it. Uploads remain private while awaiting moderation. If approved, the photo and uploader display name are visible to signed-in members. You can delete your own photo at any time; account deletion also removes photos linked to that account."],
    ["How we use information", "We use information to respond to enquiries, coordinate requested travel arrangements, provide customer support, and improve this website. We do not sell personal information."],
    ["Cookies and tracking", "This website may use essential cookies for basic functionality. Optional analytics or marketing technologies should only be enabled with your consent where required."],
    ["Third-party services", "Maps, payment providers, social networks and other external services may process data under their own privacy policies. We only share information needed to fulfil a service you request."],
    ["Data security and retention", "We use reasonable safeguards and retain information only for as long as needed for the purpose collected or as required by applicable law. No online transmission can be guaranteed completely secure."],
    ["Your choices and rights", "Depending on where you live, you may have rights to access, correct or request deletion of personal information. Contact us using the details below to make a request."],
    ["Contact", "Use the contact form to prepare a privacy question. The form must be connected to an approved business contact before submissions can be received."]
  ] },
  terms: { title: "Terms & conditions", intro: "These terms explain the basics of using our website and enquiring about or booking a journey. Please read them before confirming a trip.", sections: [
    ["Using this website", "Use the site lawfully and do not interfere with its operation or attempt to access systems or information that are not intended for you."],
    ["Community photo uploads", "Upload only travel photos that you have the right to share and that do not violate another person's privacy. Photos are reviewed before being shown to signed-in members. You may delete your own uploads at any time; TREKKING may reject or remove content that is inappropriate or not authorized."],
    ["Bookings and confirmation", "A booking is confirmed only when we provide written confirmation and the required payment has been received. Enquiries and itinerary requests are not confirmed bookings."],
    ["Pricing and availability", "Prices, departure dates and availability can change until a booking is confirmed. Any inclusions, exclusions and taxes will be stated in the applicable trip details and confirmation."],
    ["Payments", "Payment schedules and accepted methods will be shared before booking. Do not send payment details through unsecured messages. Applicable payment provider terms also apply."],
    ["Customer responsibilities", "Travellers are responsible for providing accurate details, carrying valid identification and travel documents, and following local laws and reasonable guidance from trip leaders."],
    ["Travel requirements and safety", "Check entry rules, health guidance, insurance needs and fitness requirements for your trip. Adventure travel carries inherent risks; review the trip-specific information before booking."],
    ["Changes and cancellation", "Changes, cancellations and refunds are governed by the cancellation policy and the terms included in your booking confirmation."],
    ["Liability and intellectual property", "To the extent permitted by law, website content is provided for general information. Website text, design and brand assets may not be reused without permission."]
  ] },
  cancellation: { title: "Cancellation & refund policy", intro: "Plans can change. This policy describes how cancellation requests and company-initiated changes are handled. Your booking confirmation may contain trip-specific terms.", sections: [
    ["Requesting a cancellation", "Use the contact form to prepare a written request and include your booking reference. No request is received until the website is connected to a business communication service."],
    ["Customer cancellations", "Any cancellation charges or refundable amount depend on the trip, notice period, and non-recoverable costs already committed. The exact schedule must be shown in your booking confirmation before payment."],
    ["Company cancellations", "If we cancel a departure, we will contact affected travellers with available options. Any refund or alternative arrangements will follow the terms provided for that trip and applicable law."],
    ["Refund processing", "Approved refunds are returned using the original payment method where possible. Processing time can depend on the payment provider; we will communicate the expected timeline when confirming a refund."],
    ["Rescheduling", "Date changes depend on availability and may involve a price adjustment or supplier charges. Contact us as early as possible to discuss options."],
    ["No-shows and late arrivals", "Missing a departure or arriving too late to join may be treated as a cancellation and may not be refundable. Contact the trip coordinator as soon as possible if delayed."],
    ["Force majeure", "Severe weather, access restrictions, safety concerns and other circumstances outside reasonable control may require itinerary changes or cancellation. We will explain available options under your booking terms."]
  ] },
  disclaimer: { title: "Travel disclaimer", intro: "Mountain travel is rewarding, but conditions and plans can change. Please use trip information as a guide and make informed decisions.", sections: [
    ["Information accuracy", "We take care to keep website information useful and current, but routes, opening times, prices and conditions may change. Confirm important details with us before travel."],
    ["Weather and environment", "Weather, altitude, terrain and local conditions are unpredictable. Itineraries may change to protect traveller and community safety."],
    ["Itinerary changes", "Trip leaders may adjust plans in response to conditions, access, health, local advice or other operational needs. A published itinerary is an outline, not a guarantee of every activity."],
    ["Third-party providers", "Some services may be provided by independent accommodation, transport or activity partners, subject to their own terms and operating conditions."],
    ["Personal responsibility and adventure risk", "Outdoor activities involve inherent risks. Travellers should assess their fitness, follow safety guidance, disclose relevant needs and obtain suitable travel insurance."]
  ] },
  cookies: { title: "Cookie policy", intro: "This page explains the small data files and similar technologies this website may use, and how you can manage your choices.", sections: [
    ["What cookies are", "Cookies are small files stored by your browser. Similar technologies can remember preferences or help a website understand how it is used."],
    ["Essential cookies", "Essential cookies support core site functions such as navigation and security. They cannot be switched off through our site preferences."],
    ["Analytics cookies", "If enabled, analytics cookies help us understand aggregated website use and improve pages. They should remain disabled until you consent where required."],
    ["Marketing cookies", "Marketing cookies may be used to measure campaigns or tailor promotions. We do not enable optional marketing cookies without the appropriate consent."],
    ["Managing preferences", "You can use browser settings to view, block or delete cookies. Blocking some cookies may affect site functionality. Use the cookie settings control on this site to update optional preferences."],
    ["Contact", "Use the contact form to prepare a question about this policy. No message is sent until the website is connected to a business communication service."]
  ] }
};

const main = document.querySelector("#main-content");
let messageDraftsReady;
function getMessageDrafts() {
  return messageDraftsReady ||= import("./message-drafts.js").catch(() => null);
}
const footer = document.querySelector("#site-footer");
function destinationMenuTemplate() {
  const feature = { title: "India, beyond the ordinary", image: photo("photo-1464822759023-fed622ff2c3b", 700) };
  const destinationLink = destination => `<a href="${pageFile(`destination/${destination.slug}`)}" data-feature-image="${escapeHtml(resolveSiteAsset(destination.image))}" data-feature-title="${destination.title}">${destination.title}</a>`;
  return `<li class="nav-item dropdown mega-dropdown"><a class="nav-link dropdown-toggle" href="destinations.html" role="button" data-bs-toggle="dropdown" data-bs-display="static" aria-expanded="false">Destinations</a><div class="dropdown-menu mega-menu"><div class="row g-4"><div class="col-md-4"><span class="mega-label">Find your landscape</span><a class="mega-feature" data-destination-feature-link data-default-href="destinations.html" href="destinations.html"><img data-destination-feature data-default-image="${feature.image}" src="${feature.image}" alt="${feature.title} landscape" loading="lazy" decoding="async"><span data-destination-feature-title data-default-title="${feature.title}">${feature.title}<i class="bi bi-arrow-up-right"></i></span></a></div><div class="col-md-4"><span class="mega-label">The Himalayas</span>${destinations.slice(0, 3).map(destinationLink).join("")}</div><div class="col-md-4"><span class="mega-label">Slow travel favorites</span>${destinations.slice(3).map(destinationLink).join("")}<a href="destinations.html" class="mega-all">Explore all destinations <i class="bi bi-arrow-right"></i></a></div></div></div></li>`;
}
function siteHeaderTemplate() {
  return `<div class="announcement-bar"><div class="container"><p class="mb-0"><i class="bi bi-stars me-2"></i>New season, new stories — <a href="upcoming-departures.html">discover upcoming departures</a></p></div></div><header class="site-header sticky-top"><nav class="navbar"><div class="container flex-wrap"><a class="navbar-brand" href="index.html"><img src="/api/site-assets/logo.svg" alt="TREKKING" width="154" height="41"><span class="brand-tagline">Explore More. Experience Life.</span></a><div class="header-actions d-flex align-items-center gap-2 ms-auto"><button class="btn theme-toggle" type="button" aria-label="Switch color theme"><i class="bi bi-moon-stars"></i></button><div class="theme-color-control"><button class="btn theme-color-button" type="button" aria-label="Choose a site color" aria-expanded="false" aria-controls="siteColorPalette" title="Choose a site color"><i class="bi bi-palette-fill" aria-hidden="true"></i><span class="theme-color-current" aria-hidden="true"></span></button><div class="theme-palette-popover" id="siteColorPalette" role="dialog" aria-label="Choose a site color" hidden></div></div><a class="btn btn-outline-navy" href="booking-details.html">Book now</a><a class="btn btn-primary-navy" href="trip-planner.html">Plan your trip</a></div><div class="navbar-collapse"><ul class="navbar-nav flex-row flex-wrap justify-content-center"><li class="nav-item"><a class="nav-link" href="index.html">Home</a></li><li class="nav-item"><a class="nav-link" href="destinations.html">Destinations</a></li><li class="nav-item"><a class="nav-link" href="destination-sandakphu.html">Sandakphu</a></li><li class="nav-item"><a class="nav-link" href="destination-sikkim.html">Sikkim</a></li><li class="nav-item"><a class="nav-link" href="destination-darjeeling.html">Darjeeling</a></li><li class="nav-item"><a class="nav-link" href="destination-kashmir.html">Kashmir</a></li><li class="nav-item"><a class="nav-link" href="destination-himachal.html">Himachal</a></li><li class="nav-item"><a class="nav-link" href="tour-packages.html">Tour packages</a></li><li class="nav-item"><a class="nav-link" href="trekking.html">Trekking</a></li><li class="nav-item"><a class="nav-link" href="weekend-trips.html">Weekend trips</a></li><li class="nav-item"><a class="nav-link" href="about.html">About</a></li><li class="nav-item"><a class="nav-link" href="blog.html">Journal</a></li><li class="nav-item"><a class="nav-link" href="contact.html">Contact</a></li></ul></div></div></nav></header>`;
}
if (!document.querySelector(".site-header")) document.body.insertAdjacentHTML("afterbegin", siteHeaderTemplate());
if (!document.querySelector("#mobileNav")) {
  const generatedNavbar = document.querySelector(".site-header .navbar");
  const generatedNav = generatedNavbar.querySelector(".navbar-collapse");
  const headerActions = generatedNavbar.querySelector(".header-actions");
  generatedNavbar.classList.add("navbar-expand-xl");
  generatedNav.classList.add("collapse", "order-xl-2");
  generatedNav.id = "pageDesktopNav";
  generatedNav.innerHTML = `<ul class="navbar-nav mx-auto align-items-xl-center"><li class="nav-item"><a class="nav-link" href="index.html">Home</a></li><li class="nav-item dropdown"><a class="nav-link dropdown-toggle" href="destinations.html" role="button" data-bs-toggle="dropdown" aria-expanded="false">Destinations</a><ul class="dropdown-menu"><li><a class="dropdown-item" href="destinations.html">All destinations</a></li><li><a class="dropdown-item" href="destination-sandakphu.html">Sandakphu & Singalila</a></li><li><a class="dropdown-item" href="destination-sikkim.html">Sikkim</a></li><li><a class="dropdown-item" href="destination-himachal.html">Himachal Pradesh</a></li><li><a class="dropdown-item" href="destination-darjeeling.html">Darjeeling</a></li><li><a class="dropdown-item" href="destination-kashmir.html">Kashmir</a></li></ul></li><li class="nav-item dropdown"><a class="nav-link dropdown-toggle" href="tour-packages.html" role="button" data-bs-toggle="dropdown" aria-expanded="false">Tour packages</a><ul class="dropdown-menu"><li><a class="dropdown-item" href="tour-packages.html">All journeys</a></li><li><a class="dropdown-item" href="trekking.html">Trekking expeditions</a></li><li><a class="dropdown-item" href="weekend-trips.html">Weekend escapes</a></li><li><a class="dropdown-item" href="upcoming-departures.html">Upcoming departures</a></li></ul></li><li class="nav-item"><a class="nav-link" href="trekking.html">Trekking</a></li><li class="nav-item"><a class="nav-link" href="weekend-trips.html">Weekend trips</a></li><li class="nav-item"><a class="nav-link" href="about.html">About us</a></li><li class="nav-item"><a class="nav-link" href="blog.html">Journal</a></li><li class="nav-item"><a class="nav-link" href="contact.html">Contact</a></li></ul>`;
  const destinationToggle = generatedNav.querySelector('a.nav-link[href="destinations.html"]');
  if (destinationToggle) destinationToggle.closest(".nav-item").outerHTML = destinationMenuTemplate();
  headerActions.classList.add("order-xl-3");
  headerActions.querySelector(".btn-outline-navy").classList.add("d-none", "d-xxl-inline-flex");
  headerActions.querySelector(".btn-primary-navy").classList.add("d-none", "d-sm-inline-flex");
  headerActions.insertAdjacentHTML("beforeend", `<button class="navbar-toggler ms-1" type="button" data-bs-toggle="offcanvas" data-bs-target="#mobileNav" aria-controls="mobileNav" aria-label="Open navigation"><span class="navbar-toggler-icon"></span></button>`);
  document.body.insertAdjacentHTML("beforeend", `<div class="offcanvas offcanvas-end mobile-nav" tabindex="-1" id="mobileNav" aria-labelledby="mobileNavLabel"><div class="offcanvas-header"><a href="index.html" class="navbar-brand" id="mobileNavLabel"><img src="/api/site-assets/logo.svg" alt="TREKKING" width="142" height="38"></a><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close menu"></button></div><div class="offcanvas-body"><a class="mobile-link" href="index.html">Home</a><a class="mobile-link" href="destinations.html">Destinations <i class="bi bi-arrow-up-right"></i></a><a class="mobile-link" href="destination-sandakphu.html">Sandakphu</a><a class="mobile-link" href="destination-sikkim.html">Sikkim</a><a class="mobile-link" href="destination-darjeeling.html">Darjeeling</a><a class="mobile-link" href="destination-kashmir.html">Kashmir</a><a class="mobile-link" href="destination-himachal.html">Himachal Pradesh</a><a class="mobile-link" href="tour-packages.html">Tour packages</a><a class="mobile-link" href="trekking.html">Trekking</a><a class="mobile-link" href="weekend-trips.html">Weekend trips</a><a class="mobile-link" href="about.html">About us</a><a class="mobile-link" href="blog.html">Journal</a><a class="mobile-link" href="contact.html">Contact</a><div class="mobile-nav-footer"><a class="btn btn-primary-navy w-100" href="trip-planner.html">Plan your trip <i class="bi bi-arrow-up-right ms-2"></i></a><a class="btn btn-outline-navy w-100 mt-2" href="booking-details.html">Book now</a><p class="small mt-4 mb-2">Have a question? Give us a call</p><a class="fw-semibold" href="tel:+911234567890">+91 12345 67890</a></div></div></div>`);
}
const mobileHelp = document.querySelector(".mobile-nav-footer");
document.querySelector("#pageDesktopNav .navbar-nav")?.insertAdjacentHTML("beforeend", '<li class="nav-item"><a class="nav-link" href="/shop">Gear Shop</a></li>');
mobileHelp?.insertAdjacentHTML("beforebegin", '<a class="mobile-link" href="/shop">Gear Shop</a>');
if (mobileHelp) {
  const mobileHelpText = mobileHelp.querySelector("p");
  if (mobileHelpText) mobileHelpText.textContent = "Have a question about a route?";
  mobileHelp.querySelector('a[href^="tel:"]')?.replaceWith(Object.assign(document.createElement("a"), { className: "fw-semibold", href: "contact.html", textContent: "Open the contact form" }));
}
function setDestinationMenuOpen(isOpen) {
  document.body.classList.toggle("destination-menu-open", isOpen);
}
document.querySelectorAll(".mega-dropdown").forEach(dropdown => {
  const toggle = dropdown.querySelector(".dropdown-toggle");
  dropdown.addEventListener("mouseenter", () => {
    setDestinationMenuOpen(true);
    resetDestinationPreview(dropdown.querySelector(".mega-menu"));
  });
  dropdown.addEventListener("mouseleave", () => {
    if (!toggle.classList.contains("show")) setDestinationMenuOpen(false);
  });
  toggle.addEventListener("shown.bs.dropdown", () => {
    setDestinationMenuOpen(true);
    resetDestinationPreview(dropdown.querySelector(".mega-menu"));
  });
  toggle.addEventListener("hidden.bs.dropdown", () => {
    if (!dropdown.matches(":hover")) setDestinationMenuOpen(false);
  });
});
const skipLink = document.querySelector(".skip-link");
const announcementBar = document.querySelector(".announcement-bar");
function initializeNoticeTicker() {
  if (!announcementBar) return;
  const notice = "IMPORTANT NOTICE: Departure dates, route conditions, inclusions, and pricing are confirmed with the trip team before booking.";
  announcementBar.classList.add("notice-ticker");
  announcementBar.setAttribute("role", "region");
  announcementBar.setAttribute("aria-label", "Important travel notice");
  announcementBar.innerHTML = `<div class="container notice-ticker-window"><div class="notice-ticker-track" aria-hidden="true"><span>${notice} <a href="contact.html" tabindex="-1">Contact the trip team</a><i class="bi bi-circle-fill"></i></span><span>${notice} <a href="contact.html" tabindex="-1">Contact the trip team</a><i class="bi bi-circle-fill"></i></span></div><p class="visually-hidden-focusable mb-0">${notice} <a href="contact.html">Contact the trip team</a></p></div>`;
  announcementBar.insertAdjacentHTML("beforeend", `
    <details class="app-travel-notice">
      <summary><i class="bi bi-info-circle" aria-hidden="true"></i> Travel notice <i class="bi bi-chevron-down" aria-hidden="true"></i></summary>
      <p>${notice} <a href="contact.html">Contact the trip team</a></p>
    </details>`);
}
if (featureOn("TRAVEL_NOTICE")) initializeNoticeTicker();
const headerAuthActions = document.querySelector(".site-header .header-actions");
headerAuthActions?.querySelector('a[href="trip-planner.html"]')?.insertAdjacentHTML("beforebegin", `
  <button class="btn header-trip-guide" type="button" data-open-trip-guide aria-controls="aiChatPanel" aria-expanded="false">
    <i class="bi bi-stars" aria-hidden="true"></i> Ask AI
  </button>`);
if (headerAuthActions && !headerAuthActions.querySelector("[data-open-auth]")) {
  const authButton = document.createElement("button");
  authButton.className = "btn btn-outline-navy auth-header-button";
  authButton.type = "button";
  authButton.dataset.openAuth = "";
  authButton.setAttribute("aria-label", "Sign in or create an account");
  authButton.setAttribute("aria-haspopup", "dialog");
  authButton.setAttribute("aria-controls", "authPopup");
  authButton.title = "Sign in or create an account";
  authButton.innerHTML = `<i class="bi bi-person-circle" data-auth-guest-icon aria-hidden="true"></i><img class="auth-profile-image" data-auth-avatar alt="" hidden><span class="auth-header-label">Sign in</span>`;
  const menuButton = headerAuthActions.querySelector(".navbar-toggler");
  if (menuButton) menuButton.before(authButton);
  else headerAuthActions.append(authButton);
}
if (skipLink && announcementBar && announcementBar.previousElementSibling !== skipLink) document.body.insertBefore(skipLink, announcementBar);
const mobileTabs = [
  { path: "", label: "Home", icon: "house" },
  { path: "destinations", label: "Explore", icon: "compass" },
  { path: "planner", label: "Plan", icon: "calendar3" },
  ...(featureOn("AI_TRIP_GUIDE") ? [{ label: "Ask AI", icon: "stars" }] : []),
  { path: "booking", label: "Book", icon: "ticket-perforated" }
];
document.querySelector(".site-header .navbar-brand").insertAdjacentHTML("afterend", `
  <div class="app-header-context">
    <a class="app-back" href="/" aria-label="Back to Home"><i class="bi bi-chevron-left" aria-hidden="true"></i></a>
    <span class="app-screen-title"></span>
  </div>`);
document.body.insertAdjacentHTML("beforeend", `
  <nav class="app-tabbar" aria-label="Primary mobile navigation">
    ${mobileTabs.filter(tab => !tab.path || pageFeatureOn(tab.path)).map(({ path, label, icon }) => {
      const content = `<span class="app-tab-icon"><i class="bi bi-${icon}" aria-hidden="true"></i></span><span>${label}</span>`;
      if (path === undefined) {
        return `<button class="app-tab" type="button" data-open-trip-guide aria-controls="aiChatPanel" aria-expanded="false">${content}</button>`;
      }
      return `<a class="app-tab" href="${pageFile(path)}" data-app-tab="${path}">${content}</a>`;
    }).join("")}
  </nav>`);
const mobileAppMedia = matchMedia("(max-width: 767.98px), (max-width: 1199.98px) and (pointer: coarse)");
const updateMobileAppViewport = () => document.body.classList.toggle("mobile-app", featureOn("MOBILE_APP_LAYOUT") && mobileAppMedia.matches);
updateMobileAppViewport();
mobileAppMedia.addEventListener("change", updateMobileAppViewport);
if (!document.querySelector(".back-to-top")) document.body.insertAdjacentHTML("beforeend", `<button class="back-to-top" type="button" aria-label="Back to top"><i class="bi bi-arrow-up"></i></button>`);
if (!document.querySelector("#siteToast")) document.body.insertAdjacentHTML("beforeend", `<div class="toast-container position-fixed bottom-0 end-0 p-3"><div id="siteToast" class="toast" role="status" aria-live="polite" aria-atomic="true"><div class="toast-body"><i class="bi bi-check-circle-fill text-success me-2"></i><span>Thanks! Your request is ready.</span></div></div></div>`);
const themeButton = document.querySelector(".theme-toggle");
const colorThemeButton = document.querySelector(".theme-color-button");
const colorThemePopover = document.querySelector(".theme-palette-popover");
let storyFilmCleanup;
let galleryLightboxCleanup;
let statsVisibilityHandler;
let blogPaginationCleanup;
let cookieConsentController;
let authPopupController;
let supportChatController;
let supportChatModule;
let supportChatNotifications;
let supportChatUser;
let destinationWeatherController;
let cookieConsentInitialized = false;
let cookieFocusReturn = null;
let sectionNavigationCleanup;
let bookingAccessController;
let gearShopController;
let bookingMap;
const statsAnimationTimers = new Set();
const routeHref = path => pageFile(path);
const bookingStatusHref = reference => `${routeHref("confirmation")}?ref=${encodeURIComponent(reference)}`;
function pageFile(path) {
  if (!path || path === "index") return "/";
  let filename;
  if (path.startsWith("destination/")) filename = `destination-${path.split("/")[1]}.html`;
  else if (path.startsWith("trip/")) filename = `tour-${path.split("/")[1]}.html`;
  else if (path.startsWith("legal/")) filename = `${{ privacy: "privacy-policy", terms: "terms-conditions", cancellation: "cancellation-refund-policy", disclaimer: "travel-disclaimer", cookies: "cookie-policy" }[path.split("/")[1]] || "404"}.html`;
  else filename = ({
    packages: "tour-packages.html",
    planner: "trip-planner.html",
    booking: "booking-details.html",
    confirmation: "booking-confirmation.html",
    payment: "booking-confirmation.html",
    "payment-success": "payment-success.html",
    "payment-failed": "payment-failed.html",
    departures: "upcoming-departures.html",
    reviews: "customer-reviews.html",
    gallery: "gallery.html",
    faq: "faq.html",
    "blog/article": "blog-how-to-prepare.html"
  })[path] || `${path.replaceAll("/", "-")}.html`;
  return `/${filename.replace(/\.html$/i, "")}`;
}
function updateMobileAppNavigation(path, enquiry) {
  const [section, detail] = path.split("/");
  const bookingStatus = ["confirmation", "payment", "payment-success", "payment-failed"].includes(path);
  const journey = section === "trip" || path === "trip-detail";
  const explores = ["destination", "destinations", "hotels", "packages", "trip-results", "journey-enquiry", "trekking", "weekend-trips", "departures", "blog", "gallery", "community-photos", "shop"].includes(section);
  const activeTab = bookingStatus ? "booking" : journey || explores ? "destinations" : path;
  document.body.classList.toggle("app-home", !path);
  const shopCheckout = path === "shop" && new URLSearchParams(location.search).get("view") === "checkout";
  document.body.classList.toggle("app-form-screen", ["booking", "planner", "contact", "journey-enquiry", "reset-password", "admin"].includes(path) || bookingStatus || shopCheckout);
  document.querySelectorAll("[data-app-tab]").forEach(tab => {
    const selected = tab.dataset.appTab === activeTab;
    tab.classList.toggle("is-active", selected);
    if (selected) tab.setAttribute("aria-current", path === activeTab ? "page" : "location");
    else tab.removeAttribute("aria-current");
  });

  const routeTitles = {
    admin: path === "admin" ? adminSections[adminSection()]?.title : "",
    confirmation: "Booking status",
    payment: "Booking status",
    "trip-detail": "Journey details",
    "journey-enquiry": "Send an enquiry",
    "trip-results": "Trip results",
    shop: "Gear Shop"
  };
  const destination = ["destination", "hotels"].includes(section) && destinations.find(item => item.slug === detail);
  const title = destination
    ? section === "hotels" ? `${destination.title} stays` : destination.title
    : routeTitles[path] || cmsPages.find(([key]) => key === path)?.[1];
  const backPath = bookingStatus ? "booking"
    : journey || path === "trip-results" ? "packages"
    : section === "hotels" && destination ? `destination/${destination.slug}`
    : section === "destination" || path === "journey-enquiry" ? "destinations"
    : path === "blog/article" ? "blog"
    : path === "community-photos" ? "gallery"
    : "";
  const back = document.querySelector(".app-back");
  back.href = enquiry?.href || pageFile(backPath);
  back.setAttribute("aria-label", `Back to ${enquiry?.item.title || (section === "hotels" && destination?.title) || cmsPages.find(([key]) => key === backPath)?.[1] || "Home"}`);
  document.querySelector(".app-screen-title").textContent = title || "Trekking";
}
function seoImageFor(path, trip) {
  if (path === "shop") return "images/gear-hero.webp";
  if (trip?.image) return trip.image;
  if (path.startsWith("destination/") || path.startsWith("hotels/")) {
    const destination = destinations.find(item => item.slug === path.split("/")[1]);
    if (destination?.image) return destination.image;
  }
  if (path.startsWith("trip/")) {
    const selectedTrip = trips.find(item => item.slug === path.split("/")[1]);
    if (selectedTrip?.image) return selectedTrip.image;
  }
  if (path.startsWith("legal/")) return "images/himachal-baspa-valley.jpg";
  if (path.startsWith("blog")) return "images/sandakphu-tonglu-hut.jpg";
  if (/sikkim/i.test(path)) return "images/sikkim-tsomgo.jpg";
  if (/darjeeling|weekend/i.test(path)) return "images/darjeeling-kanchenjunga.jpg";
  if (/kashmir/i.test(path)) return "images/kashmir-pahalgam-trail.jpg";
  if (/himachal/i.test(path)) return "images/himachal-baspa-valley.jpg";
  if (/sandakphu|trekking/i.test(path)) return "images/sandakphu-ridge.jpg";
  if (path === "gallery" || path === "destinations") return "images/sikkim-tsomgo.jpg";
  return "images/sandakphu-ridge.jpg";
}
function updateSavedBookingEmail(root, html) {
  if (typeof html !== "string") return;
  const oldAddress = /[\w.%+-]+@trekking\.example(?![\w-]|\.[a-z\d])/gi;

  function updateLink(link) {
    link.setAttribute("href", bookingMailto);
    link.removeAttribute("target");
    link.removeAttribute("rel");
    link.classList.add("booking-email-link");
  }
  for (const link of root.querySelectorAll('a[href^="mailto:" i], a[href^="https://mail.google.com/" i]')) {
    const url = new URL(link.href);
    if (url.protocol === "mailto:") {
      const recipient = url.pathname.toLowerCase().replaceAll("%40", "@");
      if (recipient === bookingEmail || recipient.search(oldAddress) !== -1) updateLink(link);
    } else if (url.searchParams.get("to")?.trim().toLowerCase() === bookingEmail) {
      updateLink(link);
    }
  }

  if (html.search(oldAddress) === -1) return;
  const bookingLink = document.createElement("a");
  bookingLink.textContent = bookingEmail;
  updateLink(bookingLink);

  const textNodes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.data.search(oldAddress) !== -1 && !node.parentElement.closest("script, style, textarea")) textNodes.push(node);
  }
  for (const node of textNodes) {
    const link = node.parentElement.closest("a");
    if (link) {
      node.data = node.data.replace(oldAddress, bookingEmail);
      updateLink(link);
      continue;
    }
    const fragment = document.createDocumentFragment();
    node.data.split(oldAddress).forEach((text, index) => {
      if (index) fragment.append(bookingLink.cloneNode(true));
      fragment.append(text);
    });
    node.replaceWith(fragment);
  }
}

function rewritePageLinks(root) {
  root.querySelectorAll('a[href^="#/"]').forEach(link => {
    const path = link.getAttribute("href").replace(/^#\/?/, "").split("?")[0].replace(/\/$/, "");
    link.setAttribute("href", pageFile(path));
  });
  root.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute("href");
    if (!href || !/\.html(?=[?#]|$)/i.test(href)) return;
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return;
    url.pathname = url.pathname.replace(/index\.html$/i, "").replace(/\.html$/i, "");
    if (!url.pathname) url.pathname = "/";
    link.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
  });
}
function updateActiveNavigation(path) {
  const currentFile = pageFile(path || "index");
  const navigationLinks = document.querySelectorAll(".site-header a.nav-link, .site-header .dropdown-item, .site-header .mega-menu a, .site-header .header-actions a, .mobile-nav .mobile-link, #site-footer .footer-column a, #site-footer .footer-legal a");
  navigationLinks.forEach(link => {
    const href = link.getAttribute("href");
    const isCurrent = href && !href.startsWith("#") && !href.startsWith("mailto:") && !href.startsWith("tel:") && new URL(href, location.href).pathname === currentFile;
    link.classList.toggle("active", Boolean(isCurrent));
    if (isCurrent) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  const hasCurrentTopLevelLink = document.querySelector('.site-header .navbar-nav > .nav-item > .nav-link[aria-current="page"]');
  document.querySelectorAll(".site-header .nav-item.dropdown").forEach(item => {
    const hasCurrentChild = item.querySelector(".dropdown-menu a.active");
    const toggle = item.querySelector(":scope > .nav-link");
    const isCurrentGroup = (path.startsWith("destination/") && toggle?.getAttribute("href") === "/destinations")
      || ((["packages", "trekking", "weekend-trips", "departures", "trip-results", "trip-detail"].includes(path) || path.startsWith("trip/")) && toggle?.getAttribute("href") === "/tour-packages");
    if (!hasCurrentTopLevelLink && toggle && (hasCurrentChild || isCurrentGroup)) toggle.classList.add("active");
  });

  const activateRelatedLinks = selector => document.querySelectorAll(selector).forEach(link => link.classList.add("active"));
  if (path === "blog/article") activateRelatedLinks('.site-header .nav-link[href="/blog"], #site-footer .footer-column a[href="/blog"]');
  if (path.startsWith("destination/")) activateRelatedLinks('.mobile-nav .mobile-link[href="/destinations"]');
  if (["packages", "trekking", "weekend-trips", "departures", "trip-results", "trip-detail"].includes(path) || path.startsWith("trip/")) {
    activateRelatedLinks('#site-footer .footer-column a[href="/tour-packages"]');
    activateRelatedLinks('.mobile-nav .mobile-link[href="/tour-packages"]');
  }
  if (["confirmation", "payment", "payment-success", "payment-failed"].includes(path)) {
    activateRelatedLinks('.site-header .header-actions a[href="/booking-details"]');
  }
}
function setupSectionNavigation(root) {
  sectionNavigationCleanup?.();
  const links = [...root.querySelectorAll(".toc a[href^='#'], .legal-toc a[href^='#']")];
  const sections = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1)))).filter(Boolean);
  if (!links.length || !sections.length) return;

  const setActiveSection = section => {
    links.forEach(link => {
      const active = link.hash === `#${section.id}`;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  let frame = 0;
  const updateFromScroll = () => {
    window.cancelAnimationFrame(frame);
    frame = window.requestAnimationFrame(() => {
      const offset = 135;
      let current = sections[0];
      sections.forEach(section => {
        if (section.getBoundingClientRect().top <= offset) current = section;
      });
      setActiveSection(current);
    });
  };
  const onClick = event => {
    const link = event.target.closest("a[href^='#']");
    const section = sections.find(item => `#${item.id}` === link?.hash);
    if (section) setActiveSection(section);
  };

  root.addEventListener("click", onClick);
  window.addEventListener("scroll", updateFromScroll, { passive: true });
  window.addEventListener("resize", updateFromScroll);
  updateFromScroll();
  sectionNavigationCleanup = () => {
    window.cancelAnimationFrame(frame);
    root.removeEventListener("click", onClick);
    window.removeEventListener("scroll", updateFromScroll);
    window.removeEventListener("resize", updateFromScroll);
  };
}
const image = (src, alt, cls = "") => `<img class="${escapeHtml(cls)}" src="${escapeHtml(resolveSiteAsset(src))}" alt="${escapeHtml(alt)}" loading="lazy">`;
const breadcrumb = (items) => `<nav aria-label="Breadcrumb"><ol class="breadcrumb">${items.map((item, index) => `<li class="breadcrumb-item ${index === items.length - 1 ? "active" : ""}">${index === items.length - 1 ? item.label : `<a href="${item.href}">${item.label}</a>`}</li>`).join("")}</ol></nav>`;
const pageHero = (title, intro, imageUrl = "", crumbs = []) => `<section class="page-hero ${imageUrl ? "has-image" : ""}" ${imageUrl ? `style="--page-image:url('${escapeHtml(resolveSiteAsset(imageUrl))}')"` : ""}><div class="container">${breadcrumb([{ label: "Home", href: "#/" }, ...crumbs, { label: title }])}<span class="eyebrow mt-4">${crumbs.length ? crumbs.at(-1).label : "A little inspiration"}</span><h1>${title}</h1><p>${intro}</p></div></section>`;
const sectionHeading = (eyebrow, title, copy, centered = false) => `<div class="section-heading ${centered ? "centered" : ""}"><span class="eyebrow">${eyebrow}</span><h2>${title}</h2><p>${copy}</p></div>`;
function statsMarkup() {
  const principles = [
    { title: "Start with place", label: "Choose a region, then explore its routes and local character." },
    { title: "Find your pace", label: "Compare walking grades and trip styles before you enquire." },
    { title: "Plan with care", label: "Confirm dates, current conditions, inclusions, and price before booking." },
    { title: "Leave room", label: "Keep time for local conversations and the unexpected moments." }
  ];
  return `<div class="stats-strip journey-principles">${principles.map(principle => `<div class="stat-item"><strong>${principle.title}</strong><span>${principle.label}</span></div>`).join("")}</div>`;
}
function statsSection() {
  return `<section class="stats-section section-soft" aria-label="TREKKING at a glance"><div class="container">${statsMarkup()}</div></section>`;
}
function ratingStars(rating, maxRating = 5, labelPrefix = "Rated") {
  const numericRating = Number(rating);
  const safeRating = Number.isFinite(numericRating) ? Math.min(maxRating, Math.max(0, numericRating)) : 0;
  const displayRating = Number.isInteger(safeRating) ? String(safeRating) : safeRating.toFixed(1);
  const icons = Array.from({ length: maxRating }, (_, index) => {
    const fill = Math.round(Math.max(0, Math.min(1, safeRating - index)) * 100);
    return `<span class="rating-star" style="--star-fill:${fill}%" aria-hidden="true"><i class="bi bi-star"></i><i class="bi bi-star-fill"></i></span>`;
  }).join("");
  return `<div class="review-stars" role="img" aria-label="${labelPrefix} ${displayRating} out of ${maxRating}">${icons}<span class="rating-score" aria-hidden="true">${displayRating}/${maxRating}</span></div>`;
}
function cookieConsentTemplate() {
  return `<div class="cookie-consent" id="cookieConsent" hidden aria-hidden="true"><section class="cookie-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="cookieConsentTitle" tabindex="-1"><div class="cookie-consent-icon"><i class="bi bi-shield-lock" aria-hidden="true"></i></div><p class="eyebrow">A little note about privacy</p><h2 id="cookieConsentTitle">Your privacy matters.</h2><p class="cookie-consent-copy">We use essential storage to make this site work. With your permission, we’d also like to save optional analytics and marketing preferences on this device.</p><div class="cookie-consent-actions" data-cookie-actions><button class="btn btn-outline-navy" type="button" data-cookie-choice="necessary">Only necessary</button><button class="btn btn-outline-navy" type="button" data-cookie-manage>Choose settings</button><button class="btn btn-primary-navy" type="button" data-cookie-choice="all">Accept all</button></div><form class="cookie-settings" data-cookie-settings hidden><div class="cookie-setting-row"><div><strong>Essential</strong><small>Required for basic site operation; always active.</small></div><input class="form-check-input" type="checkbox" checked disabled aria-label="Essential storage always active"></div><label class="cookie-setting-row" for="cookieConsentAnalytics"><span><strong>Analytics</strong><small>Help us understand how the site is used.</small></span><input class="form-check-input" type="checkbox" id="cookieConsentAnalytics"></label><label class="cookie-setting-row" for="cookieConsentMarketing"><span><strong>Marketing</strong><small>Help measure promotions and campaigns.</small></span><input class="form-check-input" type="checkbox" id="cookieConsentMarketing"></label><div class="cookie-consent-actions"><button class="btn btn-outline-navy" type="button" data-cookie-back>Back</button><button class="btn btn-primary-navy" type="submit">Save choices</button></div></form><p class="cookie-consent-footnote">You can change your choice later on our <a href="cookie-policy.html">Cookie policy</a> page.</p></section></div>`;
}
function setupCookieConsent() {
  if (!document.querySelector("#cookieConsent")) document.body.insertAdjacentHTML("beforeend", cookieConsentTemplate());
  const overlay = document.querySelector("#cookieConsent");
  const dialog = overlay.querySelector(".cookie-consent-dialog");
  const summaryActions = overlay.querySelector("[data-cookie-actions]");
  const settings = overlay.querySelector("[data-cookie-settings]");
  const analytics = overlay.querySelector("#cookieConsentAnalytics");
  const marketing = overlay.querySelector("#cookieConsentMarketing");
  const consentKey = "trekking-cookie-consent";
  let previousFocus = null;
  let closeTimer = 0;

  function show() {
    window.clearTimeout(closeTimer);
    previousFocus = document.activeElement;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("cookie-consent-open");
    overlay.classList.add("is-open");
    dialog.focus();
  }
  function close() {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cookie-consent-open");
    closeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      document.dispatchEvent(new CustomEvent("trekking-cookie-consent-closed"));
    }, 220);
    previousFocus?.focus();
  }
  function saveConsent(analyticsChoice, marketingChoice) {
    sitePreferences.setItem("trekking-cookie-analytics", String(analyticsChoice));
    sitePreferences.setItem("trekking-cookie-marketing", String(marketingChoice));
    sitePreferences.setItem(consentKey, "saved");
    close();
  }
  function openSettings() {
    analytics.checked = sitePreferences.getItem("trekking-cookie-analytics") === "true";
    marketing.checked = sitePreferences.getItem("trekking-cookie-marketing") === "true";
    summaryActions.hidden = true;
    settings.hidden = false;
    if (overlay.hidden) show();
    analytics.focus();
  }
  overlay.addEventListener("click", event => {
    const choice = event.target.closest("[data-cookie-choice]");
    if (choice?.dataset.cookieChoice === "all") {
      saveConsent(true, true);
      return;
    }
    if (choice?.dataset.cookieChoice === "necessary") {
      saveConsent(false, false);
      return;
    }
    if (event.target === overlay) return;
    if (event.target.closest("[data-cookie-manage]")) {
      openSettings();
      return;
    }
    if (event.target.closest("[data-cookie-back]")) {
      settings.hidden = true;
      summaryActions.hidden = false;
    }
  });
  overlay.addEventListener("submit", event => {
    if (!event.target.matches("[data-cookie-settings]")) return;
    event.preventDefault();
    saveConsent(analytics.checked, marketing.checked);
  });
  overlay.addEventListener("keydown", event => {
    if (overlay.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (settings.hidden) saveConsent(false, false);
      else close();
    } else if (event.key === "Tab") {
      const focusable = [...dialog.querySelectorAll("button:not([hidden]), input:not([disabled]):not([hidden]), a[href]")].filter(element => !element.closest("[hidden]"));
      if (event.shiftKey && (document.activeElement === dialog || document.activeElement === focusable[0])) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && (document.activeElement === dialog || document.activeElement === focusable.at(-1))) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    }
  });
  document.addEventListener("click", event => {
    if (!event.target.closest("[data-open-cookie-settings]")) return;
    event.preventDefault();
    if (overlay.hidden) show();
    openSettings();
  });

  if (sitePreferences.getItem(consentKey) !== "saved") {
    summaryActions.hidden = false;
    settings.hidden = true;
    show();
  }
  return { openSettings, close };
}
function emailCodeFields(id) {
  return `<div data-email-challenge hidden>
    <p class="form-text" data-code-message></p>
    <label class="form-label" for="${id}">Email verification code</label>
    <input class="form-control" id="${id}" data-email-code autocomplete="one-time-code" maxlength="12" spellcheck="false" disabled>
  </div>`;
}
function authPopupTemplate() {
  return `<div class="auth-popup" id="authPopup" hidden aria-hidden="true">
    <section class="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="authPopupTitle" tabindex="-1">
      <header class="auth-panel-header">
        <img class="auth-panel-logo" src="/api/site-assets/logo.svg" alt="TREKKING" width="108" height="29">
        <button class="auth-close" type="button" data-auth-close aria-label="Close account panel"><span aria-hidden="true">×</span></button>
        <h2 id="authPopupTitle">Sign in</h2>
      </header>
      <div class="auth-panel-body">
        <div class="auth-guest-view">
          <div class="auth-tabs" role="tablist" aria-label="Account access">
            <button class="auth-tab active" id="authLoginTab" type="button" role="tab" aria-selected="true" aria-controls="authLoginPanel" data-auth-mode="login">Sign in</button>
            <button class="auth-tab" id="authSignupTab" type="button" role="tab" aria-selected="false" aria-controls="authSignupPanel" data-auth-mode="signup" tabindex="-1">Create account</button>
          </div>
          <div class="auth-social-buttons" hidden>
            <button class="auth-social-button" type="button" data-auth-provider="Google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.8 6-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.7-3.5-11.3-8.2H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M12.7 27.9a12 12 0 0 1 0-7.8v-5.3H5.8a20 20 0 0 0 0 18.4l6.9-5.3Z"/><path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.8 14.8l6.9 5.3c1.6-4.7 6.1-8 11.3-8Z"/></svg><span>Continue with Google</span></button>
            <button class="auth-social-button" type="button" data-auth-provider="Apple"><i class="bi bi-apple" aria-hidden="true"></i><span>Continue with Apple</span></button>
          </div>
          <div class="auth-divider" hidden><span>or use email</span></div>
          <form id="authLoginPanel" data-auth-panel="login" role="tabpanel" aria-labelledby="authLoginTab">
            <label class="form-label" for="authLoginEmail">Email address</label>
            <input class="form-control" id="authLoginEmail" type="email" autocomplete="email" required>
            <label class="form-label mt-3" for="authLoginPassword">Password</label>
            <input class="form-control" id="authLoginPassword" type="password" autocomplete="current-password" required minlength="12">
            <button class="auth-forgot-link" type="button" data-auth-forgot>Forgot password?</button>
            ${emailCodeFields("loginEmailCode")}
            <button class="btn btn-primary-navy w-100 mt-3" type="submit">Sign in</button>
              <button class="auth-forgot-link" type="submit" data-resend-code hidden formnovalidate>Send another code</button>
          </form>
          <div id="authSignupPanel" data-auth-panel="signup" role="tabpanel" aria-labelledby="authSignupTab" hidden>
            <form id="authSignupForm">
              <label class="form-label" for="authSignupEmail">Email address</label>
              <input class="form-control" id="authSignupEmail" type="email" autocomplete="email" maxlength="254" required>
              <p class="auth-profile-verification" data-signup-email-verified hidden><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Email verified</p>
              <label class="form-label mt-3" for="authSignupName">Username</label>
              <input class="form-control" id="authSignupName" autocomplete="nickname" minlength="2" maxlength="120" required>
              <fieldset data-signup-passwords hidden disabled>
                <label class="form-label mt-3" for="authSignupPassword">Password</label>
                <input class="form-control" id="authSignupPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
                <label class="form-label mt-3" for="authSignupConfirm">Confirm password</label>
                <input class="form-control" id="authSignupConfirm" type="password" autocomplete="new-password" minlength="12" maxlength="128" required>
              </fieldset>
              <button class="btn btn-primary-navy w-100 mt-2" type="submit" aria-describedby="authSignupHelp" disabled>Verify with Google</button>
              <p class="form-text mt-2 mb-0" id="authSignupHelp" data-auth-signup-copy>Checking Google verification…</p>
            </form>
          </div>
          <form id="authForgotPanel" data-auth-panel="forgot" aria-label="Request a password reset" hidden>
            <label class="form-label" for="authForgotEmail">Email address</label>
            <input class="form-control" id="authForgotEmail" type="email" autocomplete="email" required>
            <button class="btn btn-primary-navy w-100 mt-3" type="submit">Send reset link</button>
            <button class="auth-guest-link" type="button" data-auth-back-login>Back to sign in</button>
          </form>
          <button class="auth-guest-link" type="button" data-auth-close>Continue browsing as a guest</button>
        </div>
        <div class="auth-member-view" hidden>
          <section class="auth-account-email" data-auth-password-setup hidden>
            <button class="btn btn-outline-navy w-100" type="button" data-auth-start-password>Set a password</button>
            <div data-auth-signup-slot></div>
          </section>
          <section class="auth-profile-photo" aria-label="Profile">
            <div class="auth-profile-avatar">
              <img class="auth-profile-photo-preview" data-profile-photo-preview alt="">
              <button class="auth-profile-photo-edit" type="button" data-edit-profile-photo aria-label="Change profile photo"><span aria-hidden="true">✎</span></button>
              <input id="authProfilePhotoFile" type="file" accept="image/jpeg,image/png,image/webp" hidden>
            </div>
            <div class="auth-profile-identity">
              <p class="auth-profile-name" data-auth-name></p>
              <p class="auth-profile-email" data-auth-email></p>
              <p class="auth-profile-verification" data-auth-email-verified hidden><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Email verified</p>
              <button class="auth-profile-photo-remove" type="button" data-remove-profile-photo hidden>Remove photo</button>
              <p class="auth-profile-photo-status" data-profile-photo-status role="status"></p>
            </div>
          </section>
          <a class="auth-admin-link" href="/admin" data-auth-admin hidden><i class="bi bi-speedometer2" aria-hidden="true"></i> Admin panel <i class="bi bi-arrow-up-right ms-auto" aria-hidden="true"></i></a>
          <section class="auth-account-email" aria-labelledby="authEmailTitle">
            <div class="auth-account-email-heading">
              <h3 id="authEmailTitle"><i class="bi bi-envelope" aria-hidden="true"></i> Email address</h3>
              <button class="auth-account-refresh" type="button" data-edit-email aria-controls="authChangeEmail" aria-expanded="false">Change email</button>
            </div>
            <form id="authChangeEmail" hidden>
              <label class="form-label" for="authNewEmail">New email address</label>
              <input class="form-control" id="authNewEmail" type="email" autocomplete="email" required>
              ${emailCodeFields("profileEmailCode")}
              <button class="btn btn-primary-navy" type="submit">Send verification code</button>
              <button class="auth-forgot-link" type="submit" data-resend-code hidden formnovalidate>Send another code</button>
            </form>
          </section>
          <section class="auth-account-requests" aria-labelledby="authRequestsTitle">
            <div class="auth-account-requests-heading">
              <h3 id="authRequestsTitle" tabindex="-1"><i class="bi bi-bell" aria-hidden="true"></i> Requests &amp; notifications</h3>
              <button class="auth-account-refresh" type="button" aria-label="Refresh notifications and trip requests">Refresh</button>
            </div>
            <p class="auth-account-loading" role="status">Loading your requests…</p>
            <ul></ul>
          </section>
          <a class="btn btn-outline-navy mt-3" href="/support-chat"><i class="bi bi-chat-dots me-2" aria-hidden="true"></i>Chat with TREKKING</a>
          <button class="auth-account-signout" type="button" data-auth-logout><i class="bi bi-box-arrow-right" aria-hidden="true"></i> Sign out</button>
        </div>
        <p class="auth-form-status" id="authFormStatus" role="status" aria-live="polite"></p>
      </div>
    </section>
  </div>`;
}
function enhancePasswordFields(root = document) {
  root.querySelectorAll('input[type="password"]').forEach(input => {
    if (input.closest(".password-field")) return;
    const wrapper = document.createElement("span");
    wrapper.className = "password-field";
    input.parentNode.insertBefore(wrapper, input);
    wrapper.append(input);
    const toggle = document.createElement("button");
    toggle.className = "password-visibility-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Show password");
    toggle.setAttribute("aria-controls", input.id);
    toggle.title = "Show password";
    toggle.innerHTML = '<i class="bi bi-eye" aria-hidden="true"></i>';
    toggle.addEventListener("click", () => {
      const reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      toggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      toggle.title = reveal ? "Hide password" : "Show password";
      toggle.innerHTML = `<i class="bi ${reveal ? "bi-eye-slash" : "bi-eye"}" aria-hidden="true"></i>`;
      input.focus({ preventScroll: true });
    });
    wrapper.append(toggle);
  });
}
function initialsAvatar(user) {
  const initials = (user.name || "").trim().split(/\s+/).slice(0, 2)
    .map(part => part.match(/[\p{L}\p{N}]/u)?.[0] || "").join("").toUpperCase() || "T";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#022468"/><text x="40" y="42" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="Arial,sans-serif" font-size="30" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

if (featureOn("INSPECT_SHORTCUT_RESTRICTIONS") && main.dataset.staticPage !== "admin" && !/^\/admin(?:\.html)?\/?$/i.test(location.pathname)) {
  let isAdmin = false;
  const lastReported = new Map();
  const editableField = target => target instanceof Element && (
    target.isContentEditable || target.closest("input, textarea, select")
  );
  const block = (event, action) => {
    event.preventDefault();
    if (!event.isTrusted || event.repeat || !featureOn("ADMIN_PANEL", "ACCOUNTS")) return;
    const now = performance.now();
    if (now - (lastReported.get(action) ?? -Infinity) < 2000) return;
    lastReported.set(action, now);
    fetch("/api/site-activity", {
      method: "POST", headers: { "Content-Type": "application/json" },
      referrerPolicy: "no-referrer", keepalive: true,
      body: JSON.stringify({ action, path: location.pathname })
    }).catch(() => {});
  };

  window.addEventListener("trekking-auth-state", event => { isAdmin = event.detail?.user?.isAdmin === true; });
  document.addEventListener("contextmenu", event => {
    if (!isAdmin && !editableField(event.target)) block(event, "context_menu");
  }, true);

  document.addEventListener("copy", event => {
    if (isAdmin || editableField(event.target) || editableField(document.activeElement)) return;
    const selection = document.getSelection();
    if (selection && !selection.isCollapsed) block(event, "copy");
  }, true);

  document.addEventListener("dragstart", event => {
    if (isAdmin || editableField(event.target) || !(event.target instanceof Element)) return;
    const selection = document.getSelection();
    if (event.target.closest("img")) block(event, "image_drag");
    else if (selection && !selection.isCollapsed && selection.containsNode(event.target, true)) block(event, "text_drag");
  }, true);

  document.addEventListener("keydown", event => {
    if (isAdmin || event.isComposing) return;
    const key = event.key.toLowerCase();
    const devTools = ["i", "j", "c", "k"].includes(key);
    const windowsShortcut = event.ctrlKey && !event.metaKey && !event.altKey
      && ((event.shiftKey && devTools) || (!event.shiftKey && key === "u"));
    const macShortcut = event.metaKey && event.altKey && !event.ctrlKey && (devTools || key === "u");
    if (key === "f12" || windowsShortcut || macShortcut) block(event, key === "u" ? "view_source" : "devtools");
  }, true);
}

function setupAuthPopup() {
  if (!document.querySelector("#authPopup")) document.body.insertAdjacentHTML("beforeend", authPopupTemplate());
  const overlay = document.querySelector("#authPopup");
  enhancePasswordFields(overlay);
  const dialog = overlay.querySelector(".auth-dialog");
  const panelBody = overlay.querySelector(".auth-panel-body");
  const title = overlay.querySelector("#authPopupTitle");
  const guestView = overlay.querySelector(".auth-guest-view");
  const memberView = overlay.querySelector(".auth-member-view");
  const tabs = [...overlay.querySelectorAll("[data-auth-mode]")];
  const tabList = overlay.querySelector(".auth-tabs");
  const signupPanel = overlay.querySelector("#authSignupPanel");
  const signupCopy = signupPanel.querySelector("[data-auth-signup-copy]");
  const signupForm = signupPanel.querySelector("#authSignupForm");
  const signupEmail = signupForm.querySelector("#authSignupEmail");
  const signupName = signupForm.querySelector("#authSignupName");
  const signupButton = signupForm.querySelector('button[type="submit"]');
  const signupPasswords = signupForm.querySelector("[data-signup-passwords]");
  const signupVerified = signupForm.querySelector("[data-signup-email-verified]");
  const passwordSetup = overlay.querySelector("[data-auth-password-setup]");
  const startPassword = passwordSetup.querySelector("[data-auth-start-password]");
  const providers = overlay.querySelector(".auth-social-buttons");
  const providerButtons = [...providers.querySelectorAll("[data-auth-provider]")];
  const divider = overlay.querySelector(".auth-divider");
  const status = overlay.querySelector("#authFormStatus");
  const sessionKey = "trekking-auth-prompt-seen";
  const signupKey = "trekking-view-account-after-signup";
  let returnFocus = null;
  let closeTimer;
  let signedInUser;
  let enabledProviders = {};
  let providersLoaded = false;
  let activeMode = "login";
  let authPopupOpenedAutomatically = false;

  const emailForm = memberView.querySelector("#authChangeEmail");
  const editEmail = memberView.querySelector("[data-edit-email]");
  function showEmailForm(show) {
    emailForm.hidden = !show;
    editEmail.textContent = show ? "Cancel" : "Change email";
    editEmail.setAttribute("aria-expanded", String(show));
    emailForm.reset();
    resetChallenge(emailForm);
    status.textContent = "";
    if (show) emailForm.querySelector("input").focus();
  }
  editEmail.addEventListener("click", () => showEmailForm(emailForm.hidden));
  function resetChallenge(form) {
    const challenge = form.querySelector("[data-email-challenge]");
    if (!challenge) return;
    challenge.hidden = true;
    form.querySelector("[data-resend-code]").hidden = true;
    const code = challenge.querySelector("input");
    code.value = "";
    code.disabled = true;
    code.required = false;
    const submit = form.querySelector('button[type="submit"]:not([data-resend-code])');
    if (submit.dataset.originalLabel) submit.textContent = submit.dataset.originalLabel;
  }
  overlay.addEventListener("input", event => {
    if (event.target.matches('input[type="email"]') && event.target.form) resetChallenge(event.target.form);
  });
  const accountRequests = memberView.querySelector(".auth-account-requests");
  const profilePhoto = memberView.querySelector(".auth-profile-photo");
  const profilePhotoEdit = profilePhoto.querySelector("[data-edit-profile-photo]");
  const profilePhotoInput = profilePhoto.querySelector("#authProfilePhotoFile");
  const profilePhotoStatus = profilePhoto.querySelector("[data-profile-photo-status]");
  const profilePhotoRemove = profilePhoto.querySelector("[data-remove-profile-photo]");
  profilePhotoEdit.addEventListener("click", () => profilePhotoInput.click());

  async function removeProfilePhoto() {
    profilePhotoRemove.disabled = true;
    profilePhotoStatus.textContent = "Removing photo…";
    try {
      const response = await fetch("/api/auth/profile-image", { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The photo could not be removed.");
      signedInUser = result.user;
      profilePhotoStatus.textContent = "Photo removed.";
      renderAccountState();
    } catch (error) {
      profilePhotoStatus.textContent = error.message || "The photo could not be removed.";
    } finally {
      profilePhotoRemove.disabled = false;
    }
  }

  profilePhotoInput.addEventListener("change", async () => {
    const file = profilePhotoInput.files?.[0];
    if (!file) return;
    if (! ["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 1_048_576) {
      profilePhotoStatus.textContent = "Choose a JPG, PNG, or WebP image smaller than 1 MB.";
      profilePhotoInput.value = "";
      return;
    }
    const upload = new FormData();
    upload.append("file", file);
    profilePhotoInput.disabled = true;
    profilePhotoEdit.disabled = true;
    profilePhotoStatus.textContent = "Uploading photo…";
    try {
      const response = await fetch("/api/auth/profile-image", { method: "POST", body: upload });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The photo could not be uploaded.");
      signedInUser = result.user;
      profilePhotoStatus.textContent = "Profile photo updated.";
      renderAccountState();
    } catch (error) {
      profilePhotoStatus.textContent = error.message || "The photo could not be uploaded.";
    } finally {
      profilePhotoInput.disabled = false;
      profilePhotoEdit.disabled = false;
      profilePhotoInput.value = "";
    }
  });
  profilePhotoRemove.addEventListener("click", removeProfilePhoto);

  const requestList = accountRequests.querySelector("ul");
  const requestStatus = accountRequests.querySelector(".auth-account-loading");
  const requestRefresh = accountRequests.querySelector(".auth-account-refresh");
  const requestTypes = { booking: "Booking request", planner: "Trip plan", contact: "Enquiry", photo: "Traveller photo" };
  let accountKey = "";
  let requestController;
  let refreshQueued = false;
  let requestsSignature;
  let lastRequestsRefresh = 0;
  let seenDecisions = Object.create(null);
  let pendingDecisions = [];
  let decisionSocket;
  let reconnectAfter = 0;
  let reconnectDelay = 1_000;

  function decisionStorageKey() {
    return `trekking-seen-decisions-v2:${signedInUser.id}`;
  }

  function readSeenDecisions() {
    try { Object.assign(seenDecisions, JSON.parse(sitePreferences.getItem(decisionStorageKey()) || "{}")); }
    catch { /* Keep acknowledgements for this page if storage is unavailable. */ }
  }

  function saveSeenDecisions() {
    try { sitePreferences.setItem(decisionStorageKey(), JSON.stringify(seenDecisions)); }
    catch { /* The account history is still available. */ }
  }

  function acknowledgeDecisionNotifications() {
    if (!signedInUser) return;
    readSeenDecisions();
    for (const decision of pendingDecisions) seenDecisions[decision.reference] = decisionStamp(decision);
    saveSeenDecisions();
    pendingDecisions = [];
    decisionSoundPending = false;
    document.querySelector("#siteDecisionNotification")?.remove();
  }

  function renderRequests(requests) {
    const signature = JSON.stringify(requests);
    if (signature === requestsSignature) return;
    requestsSignature = signature;
    const rows = requests.map(request => {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = request.trip;
      const detail = document.createElement("span");
      detail.textContent = `${requestTypes[request.type] || "Request"} · ${request.status}${request.paymentStatus === "paid" ? " · Deposit paid" : ""}`;
      item.append(title, detail);
      if (request.type === "booking" && featureOn("BOOKING_STATUS")) {
        const statusLink = document.createElement("a");
        statusLink.href = bookingStatusHref(request.reference);
        statusLink.textContent = "View booking status";
        item.append(statusLink);
      }
      if (request.notification && featureOn("DECISION_NOTIFICATIONS")) {
        const notification = document.createElement("span");
        notification.className = `auth-request-notification is-${request.status}`;
        notification.textContent = request.notification;
        item.append(notification);
      }
      return item;
    });
    requestList.replaceChildren(...rows);
  }

  function renderDecisionNotifications(decisions) {
    readSeenDecisions();
    let upgraded = false;
    pendingDecisions = decisions.filter(decision => {
      if (!decision.notification) return false;
      if (seenDecisions[decision.reference] === decision.status) {
        seenDecisions[decision.reference] = decisionStamp(decision);
        upgraded = true;
      }
      return seenDecisions[decision.reference] !== decisionStamp(decision);
    });
    if (upgraded) saveSeenDecisions();
    if (!pendingDecisions.length) {
      document.querySelector("#siteDecisionNotification")?.remove();
      return;
    }
    showDecisionNotification(pendingDecisions, acknowledgeDecisionNotifications, () => {
      open(true);
      if (!overlay.classList.contains("is-open")) return;
      acknowledgeDecisionNotifications();
      const heading = accountRequests.querySelector("h3");
      heading.focus();
      heading.scrollIntoView({ block: "nearest" });
    });
  }

  async function loadAccountRequests(queueIfLoading = false) {
    if (!signedInUser || !featureOn("ACCOUNT_HISTORY")) return;
    if (requestController) {
      refreshQueued ||= queueIfLoading;
      return;
    }
    const controller = new AbortController();
    requestController = controller;
    requestRefresh.disabled = true;
    if (!requestList.childElementCount && !requestsSignature) requestStatus.textContent = "Loading your requests…";
    const timeout = window.setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await fetch("/api/account/requests", { cache: "no-store", signal: controller.signal });
      if (requestController !== controller) return;
      if (response.status === 401) {
        signedInUser = null;
        renderAccountState();
        return;
      }
      const result = await response.json();
      if (requestController !== controller) return;
      if (!response.ok) throw new Error(result.error || "Requests could not be loaded.");
      if (!Array.isArray(result.requests)) throw new Error("The server returned an invalid requests list.");
      lastRequestsRefresh = Date.now();
      const decisions = Array.isArray(result.decisions) ? result.decisions : result.requests.filter(request => request.notification);
      const requests = new Map([...decisions, ...result.requests].map(request => [request.reference, request]));
      renderRequests([...requests.values()]);
      requestStatus.textContent = requests.size ? "" : "No requests or notifications yet.";
      if (featureOn("DECISION_NOTIFICATIONS")) renderDecisionNotifications(decisions);
    } catch (error) {
      if (requestController === controller) {
        lastRequestsRefresh = 0;
        if (!requestsSignature) {
          requestStatus.textContent = error.name === "AbortError"
            ? "Requests are taking too long to load. Tap Refresh to try again."
            : (error.message || "Requests could not be loaded. Tap Refresh to try again.");
        }
      }
    } finally {
      window.clearTimeout(timeout);
      if (requestController === controller) {
        requestController = null;
        requestRefresh.disabled = false;
        if (refreshQueued) {
          refreshQueued = false;
          loadAccountRequests();
        }
      }
    }
  }

  function disconnectDecisionSocket() {
    const socket = decisionSocket;
    decisionSocket = null;
    socket?.close();
  }

  function connectDecisionSocket() {
    if (!featureOn("ACCOUNT_HISTORY", "DECISION_NOTIFICATIONS", "LIVE_UPDATES") || !signedInUser || decisionSocket || document.hidden || Date.now() < reconnectAfter || !window.WebSocket) return;
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    let socket;
    try { socket = new WebSocket(`${protocol}//${location.host}/api/account/decision-events`); }
    catch { return; }
    decisionSocket = socket;
    socket.addEventListener("open", () => {
      if (decisionSocket !== socket) return;
      reconnectDelay = 1_000;
      loadAccountRequests(true);
    });
    socket.addEventListener("message", event => {
      if (decisionSocket !== socket) return;
      try {
        if (JSON.parse(event.data).type === "decisions_changed") loadAccountRequests(true);
      } catch { /* Ignore an invalid update signal. */ }
    });
    socket.addEventListener("close", () => {
      if (decisionSocket !== socket) return;
      decisionSocket = null;
      reconnectAfter = Date.now() + reconnectDelay;
      reconnectDelay = Math.min(reconnectDelay * 2, 60_000);
      if (!document.hidden) loadAccountRequests(true);
    });
  }

  function syncDecisionAccount() {
    const key = signedInUser ? `${signedInUser.id}:${signedInUser.email}` : "";
    if (accountKey === key) return;
    accountKey = key;
    requestController?.abort();
    requestController = null;
    refreshQueued = false;
    lastRequestsRefresh = reconnectAfter = 0;
    reconnectDelay = 1_000;
    disconnectDecisionSocket();
    seenDecisions = Object.create(null);
    pendingDecisions = [];
    decisionSoundPending = false;
    requestsSignature = undefined;
    requestList.replaceChildren();
    requestStatus.textContent = "Loading your requests…";
    requestRefresh.disabled = false;
    document.querySelector("#siteDecisionNotification")?.remove();
  }

  function refreshVisibleDecisions() {
    if (!signedInUser || document.hidden) return;
    connectDecisionSocket();
    loadAccountRequests(true);
  }

  requestRefresh.addEventListener("click", () => loadAccountRequests(true));
  document.addEventListener("visibilitychange", refreshVisibleDecisions);
  window.addEventListener("online", () => {
    reconnectAfter = 0;
    refreshVisibleDecisions();
  });
  window.addEventListener("storage", event => {
    if (signedInUser && event.key === decisionStorageKey()) renderDecisionNotifications(pendingDecisions);
  });
  window.addEventListener("pageshow", event => { if (event.persisted) refreshVisibleDecisions(); });
  window.addEventListener("pagehide", disconnectDecisionSocket);

  function renderAccountState() {
    const focusWasInGuestView = guestView.contains(document.activeElement);
    guestView.hidden = Boolean(signedInUser);
    memberView.hidden = !signedInUser;
    memberView.querySelector("[data-auth-admin]").hidden = !featureOn("ADMIN_PANEL") || !signedInUser?.isAdmin;
    passwordSetup.hidden = !signedInUser?.canSetPassword;
    if (!signedInUser?.canSetPassword && signupForm.parentElement !== signupPanel) {
      signupPanel.append(signupForm);
      signupForm.reset();
      signupEmail.readOnly = false;
      signupPasswords.disabled = true;
      signupPasswords.hidden = true;
      signupVerified.hidden = true;
      signupButton.textContent = "Verify with Google";
      startPassword.hidden = false;
      updateProviderVisibility();
    }
    syncDecisionAccount();
    if (signedInUser) {
      title.textContent = "Your account";
      status.textContent = "";
      const preview = profilePhoto.querySelector("[data-profile-photo-preview]");
      const fallbackAvatar = initialsAvatar(signedInUser);
      preview.onerror = signedInUser.avatarUrl ? () => { preview.onerror = null; preview.src = fallbackAvatar; } : null;
      preview.src = signedInUser.avatarUrl || fallbackAvatar;
      profilePhoto.querySelector("[data-auth-name]").textContent = signedInUser.name || "Your profile";
      profilePhoto.querySelector("[data-auth-email]").textContent = signedInUser.email || "";
      profilePhoto.querySelector("[data-auth-email-verified]").hidden = !signedInUser.emailVerified;
      profilePhotoRemove.hidden = !signedInUser.avatarUrl?.startsWith("/api/auth/profile-image");
      if (focusWasInGuestView && !overlay.hidden) dialog.focus({ preventScroll: true });
    }
    document.querySelectorAll("[data-open-auth]").forEach(button => {
      const label = signedInUser ? "" : "Sign in";
      button.classList.toggle("is-authenticated", Boolean(signedInUser));
      button.querySelector(".auth-header-label")?.replaceChildren(document.createTextNode(label));
      const avatar = button.querySelector("[data-auth-avatar]");
      const guestIcon = button.querySelector("[data-auth-guest-icon]");
      if (avatar && guestIcon) {
        if (signedInUser) {
          const fallbackAvatar = initialsAvatar(signedInUser);
          avatar.onerror = signedInUser.avatarUrl ? () => { avatar.onerror = null; avatar.src = fallbackAvatar; } : null;
          avatar.src = signedInUser.avatarUrl || fallbackAvatar;
          avatar.alt = "Account profile";
          avatar.hidden = false;
          guestIcon.hidden = true;
        } else {
          avatar.hidden = true;
          avatar.removeAttribute("src");
          guestIcon.hidden = false;
        }
      }
      button.setAttribute("aria-label", signedInUser ? "Account profile" : "Sign in or create an account");
      button.title = signedInUser ? "Account profile" : "Sign in or create an account";
    });
    connectDecisionSocket();
    loadAccountRequests();

    supportChatUser = signedInUser;
    window.dispatchEvent(new CustomEvent("trekking-auth-state", { detail: { user: signedInUser } }));
    if (signedInUser && authPopupOpenedAutomatically) close();
  }

  function updateProviderVisibility() {
    providerButtons.forEach(button => {
      button.hidden = !enabledProviders[button.dataset.authProvider.toLowerCase()];
    });
    const availableProviders = providerButtons.filter(button => !button.hidden);
    providers.hidden = activeMode !== "login" || !availableProviders.length;
    divider.hidden = providers.hidden;
    if (providersLoaded && signupForm.parentElement === signupPanel) {
      signupButton.disabled = !enabledProviders.google;
      signupCopy.textContent = enabledProviders.google
        ? "Set your password after Google confirms your email. No email code is needed."
        : "Google verification is temporarily unavailable.";
    }
  }

  function setMode(mode) {
    const forgotPassword = mode === "forgot";
    activeMode = mode;
    title.textContent = { login: "Sign in", signup: "Create account", forgot: "Reset password" }[mode];
    tabList.hidden = forgotPassword;
    updateProviderVisibility();
    tabs.forEach(tab => {
      const active = tab.dataset.authMode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    guestView.querySelectorAll("[data-auth-panel]").forEach(panel => {
      panel.hidden = panel.dataset.authPanel !== mode;
    });
    status.textContent = forgotPassword ? "Enter your account email and we’ll send a reset link if an account exists." : "";
    panelBody.scrollTop = 0;
  }
  function positionPanel() {
    const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom || 0;
    overlay.style.setProperty("--auth-header-bottom", `${Math.max(0, Math.ceil(headerBottom))}px`);
  }
  window.addEventListener("resize", () => {
    if (!overlay.hidden) requestAnimationFrame(positionPanel);
  });

  function close() {
    if (!overlay.classList.contains("is-open")) return;
    overlay.classList.remove("is-open");
    returnFocus?.focus({ preventScroll: true });
    overlay.setAttribute("aria-hidden", "true");
    siteSession.setItem(sessionKey, "true");
    authPopupOpenedAutomatically = false;
    closeTimer = window.setTimeout(() => {
      overlay.hidden = true;
      document.documentElement.classList.remove("auth-popup-open");
    }, 220);
  }
  function open(force = false, trigger = document.activeElement) {
    if (!force && (signedInUser || siteSession.getItem(sessionKey) === "true")) return;
    const cookieDialog = document.querySelector("#cookieConsent");
    if ((cookieDialog && !cookieDialog.hidden) || overlay.classList.contains("is-open")) return;
    window.clearTimeout(closeTimer);
    returnFocus = trigger;
    document.documentElement.classList.add("auth-popup-open");
    positionPanel();
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    overlay.classList.add("is-open");
    authPopupOpenedAutomatically = !force;
    if (!signedInUser) setMode("login");
    panelBody.scrollTop = 0;
    dialog.focus({ preventScroll: true });
    if (signedInUser) loadAccountRequests();
  }
  function showAccountAfterSignup() {
    if (!siteSession.getItem(signupKey) || !signedInUser?.emailVerified) return false;
    open(true);
    if (overlay.hidden) return false;
    let pending;
    try { pending = JSON.parse(siteSession.getItem(signupKey)); } catch { /* Discard an incomplete signup. */ }
    siteSession.removeItem(signupKey);
    if (pending?.email && pending.email !== signedInUser.email.toLowerCase()) {
      status.textContent = "Google confirmed a different email. Sign out and choose the address you entered to continue.";
    } else if (signedInUser.canSetPassword) {
      showPasswordSetup(pending?.name);
    }
    return true;
  }
  function showPasswordSetup(name = signedInUser.name) {
    if (!signedInUser?.canSetPassword) return;
    passwordSetup.querySelector("[data-auth-signup-slot]").append(signupForm);
    signupEmail.value = signedInUser.email;
    signupEmail.readOnly = true;
    signupName.value = name;
    signupVerified.hidden = false;
    signupPasswords.hidden = false;
    signupPasswords.disabled = false;
    signupButton.disabled = false;
    signupButton.textContent = "Save username and password";
    signupCopy.textContent = "Use at least 12 characters for your password.";
    startPassword.hidden = true;
    panelBody.scrollTop = 0;
    signupName.focus({ preventScroll: true });
  }

  function continueWithProvider(provider, signup = false) {
    const url = new URL(`/auth/${provider}`, location.origin);
    if (signup) url.searchParams.set("signup", "1");
    if (currentRoute() === "support-chat") url.searchParams.set("return_to", "/support-chat");
    location.assign(url);
  }

  startPassword.addEventListener("click", () => showPasswordSetup());
  signupForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (signupButton.disabled) return;
    if (!signedInUser) {
      siteSession.setItem(signupKey, JSON.stringify({
        email: signupEmail.value.trim().toLowerCase(),
        name: signupName.value.trim()
      }));
      continueWithProvider("google", true);
      return;
    }
    if (!signedInUser.canSetPassword) return;
    const password = signupForm.querySelector("#authSignupPassword").value;
    if (password !== signupForm.querySelector("#authSignupConfirm").value) {
      status.textContent = "The passwords don’t match.";
      signupForm.querySelector("#authSignupConfirm").focus();
      return;
    }
    signupButton.disabled = true;
    status.textContent = "Saving your account…";
    try {
      const result = await postLocalRequest("/api/auth/setup-password", { name: signupName.value.trim(), password });
      signedInUser = result.user;
      renderAccountState();
      status.textContent = "Your password is ready. You can sign in with your email and password.";
      dialog.focus({ preventScroll: true });
    } catch (error) {
      status.textContent = error.message || "Your password could not be saved.";
    } finally {
      signupButton.disabled = !signedInUser?.canSetPassword && !enabledProviders.google;
    }
  });

  overlay.addEventListener("click", async event => {
    const modeTab = event.target.closest("[data-auth-mode]");
    if (modeTab) setMode(modeTab.dataset.authMode);
    else if (event.target.closest("[data-auth-forgot]")) {
      setMode("forgot");
      overlay.querySelector("#authForgotEmail").focus();
    }
    else if (event.target.closest("[data-auth-back-login]")) {
      setMode("login");
      overlay.querySelector("#authLoginEmail").focus();
    }
    else if (event.target.closest("[data-auth-provider]")) {
      const provider = event.target.closest("[data-auth-provider]").dataset.authProvider.toLowerCase();
      if (enabledProviders[provider]) {
        siteSession.removeItem(signupKey);
        continueWithProvider(provider);
      }
    }
    else if (event.target.closest("[data-auth-logout]")) {
      try {
        const response = await fetch("/api/auth/logout", { method: "POST" });
        if (!response.ok) throw new Error("Sign-out failed");
        signedInUser = null;
        showEmailForm(false);
        profilePhotoStatus.textContent = "";
        renderAccountState();
        setMode("login");
        dialog.focus({ preventScroll: true });
      } catch {
        status.textContent = "Sign-out could not be completed. Please try again.";
      }
    }
    else if (event.target === overlay || event.target.closest("[data-auth-close]")) close();
  });
  overlay.addEventListener("submit", async event => {
    if (!event.target.matches("form[data-auth-panel], #authChangeEmail")) return;
    event.preventDefault();
    if (event.target.dataset.authPanel === "forgot") {
      const button = event.target.querySelector('button[type="submit"]');
      button.disabled = true;
      status.textContent = "Sending reset link…";
      try {
        const response = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: event.target.querySelector("#authForgotEmail").value, recaptchaToken: activeRecaptchaToken })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "The reset request could not be completed.");
        status.textContent = result.message;
        event.target.reset();
      } catch (error) {
        status.textContent = error.message || "The reset request could not be completed.";
      } finally {
        button.disabled = false;
      }
      return;
    }
    const form = event.target;
    const changeEmail = form === emailForm;
    const email = form.querySelector('input[type="email"]').value.trim();
    const code = form.querySelector("[data-email-code]");
    const button = form.querySelector('button[type="submit"]:not([data-resend-code])');
    const resend = form.querySelector("[data-resend-code]");
    if (button.disabled) return;
    button.disabled = resend.disabled = true;
    status.textContent = "Connecting securely…";
    try {
      const action = changeEmail ? "change-email" : "login";
      const response = await fetch(`/api/auth/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          code: code.disabled || event.submitter === resend ? undefined : code.value,
          password: changeEmail ? undefined : form.querySelector("#authLoginPassword").value,
          recaptchaToken: activeRecaptchaToken
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Account access failed.");
      if (result.verificationRequired) {
        if (form.querySelector('input[type="email"]').value.trim() !== email) return;
        form.querySelector("[data-email-challenge]").hidden = false;
        form.querySelector("[data-code-message]").textContent = `Enter the 12-character code sent to ${email}. It expires in 10 minutes.`;
        resend.hidden = false;
        code.disabled = false;
        code.required = true;
        code.value = "";
        button.dataset.originalLabel ||= button.textContent;
        button.textContent = changeEmail ? "Verify and update email" : "Verify and sign in";
        status.textContent = "";
        code.focus();
        return;
      }
      signedInUser = result.user;
      if (!changeEmail && signedInUser?.isAdmin && featureOn("ADMIN_PANEL") && currentRoute() !== "admin") {
        location.replace("/admin");
        return;
      }
      form.reset();
      resetChallenge(form);
      if (changeEmail) showEmailForm(false);
      renderAccountState();
    } catch (error) {
      status.textContent = error.message || "Account access is temporarily unavailable.";
    } finally {
      button.disabled = resend.disabled = false;
    }
  });
  overlay.addEventListener("keydown", event => {
    if (!overlay.classList.contains("is-open")) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "Tab") {
      const focusable = [...dialog.querySelectorAll("button:not([disabled]), input:not([disabled]), a[href]")]
        .filter(element => element.tabIndex >= 0 && !element.closest("[hidden], [data-feature-off]"));
      if (event.shiftKey && (document.activeElement === dialog || document.activeElement === focusable[0])) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && (document.activeElement === dialog || document.activeElement === focusable.at(-1))) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    } else if (tabs.includes(event.target) && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const visibleTabs = tabs.filter(tab => !tab.hasAttribute("data-feature-off"));
      const nextTab = event.key === "Home" ? visibleTabs[0] : event.key === "End" ? visibleTabs.at(-1) : visibleTabs.find(tab => tab !== event.target);
      if (!nextTab) return;
      setMode(nextTab.dataset.authMode);
      nextTab.focus();
    }
  });

  fetch("/api/auth/providers").then(response => response.ok ? response.json() : null).then(result => {
    enabledProviders = result?.providers || {};
  }).catch(() => {}).finally(() => {
    providersLoaded = true;
    updateProviderVisibility();
  });
  fetch("/api/auth/me").then(response => response.json()).then(result => {
    if (signedInUser !== undefined) return;
    signedInUser = result.user || null;
    renderAccountState();
    showAccountAfterSignup();
  }).catch(() => {});
  window.setInterval(() => {
    if (!signedInUser || document.hidden) return;
    connectDecisionSocket();
    const live = decisionSocket && decisionSocket.readyState === WebSocket.OPEN;
    if (!live || Date.now() - lastRequestsRefresh >= 60_000) loadAccountRequests();
  }, 5_000);
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-open-auth]");
    if (!trigger) return;
    event.preventDefault();
    open(true, trigger);
  });

  if (featureOn("AUTO_SIGN_IN_PROMPT") && sitePreferences.getItem("trekking-cookie-consent") === "saved") window.setTimeout(open, 300);
  else document.addEventListener("trekking-cookie-consent-closed", () => {
    window.setTimeout(() => { if (!showAccountAfterSignup()) open(); }, 260);
  }, { once: true });
  return { close, open };
}
function setupBlogPagination(root) {
  const grid = root.querySelector("#articleGrid");
  const pagination = root.querySelector('[aria-label="Blog pages"]');
  const search = root.querySelector("#articleSearch");
  if (!grid || !pagination) return;
  const cards = [...grid.querySelectorAll(".article-result")];
  const emptyMessage = document.createElement("div");
  emptyMessage.className = "col-12";
  emptyMessage.innerHTML = noResultsMarkup("No stories match your search. Try another keyword or category.");
  emptyMessage.hidden = true;
  grid.append(emptyMessage);
  const pageSize = 3;
  let currentPage = 1;
  let activeCategory = "all";
  if (search) search.value = new URLSearchParams(location.search).get("q") || "";
  let query = search?.value.toLowerCase().trim() || "";

  function render() {
    const matches = cards.filter(card => (activeCategory === "all" || card.dataset.category === activeCategory) && card.dataset.search.includes(query));
    const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const start = (currentPage - 1) * pageSize;
    const currentCards = new Set(matches.slice(start, start + pageSize));
    cards.forEach(card => card.classList.toggle("d-none", !currentCards.has(card)));
    emptyMessage.hidden = matches.length > 0;
    pagination.hidden = pageCount <= 1;
    const items = [];
    const addControl = (label, page, disabled = false, active = false, ariaLabel = "") => {
      items.push(`<li class="page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}"><button class="page-link" type="button" data-article-page="${page}" ${disabled ? "disabled" : ""} ${active ? 'aria-current="page"' : ""} ${ariaLabel ? `aria-label="${ariaLabel}"` : ""}>${label}</button></li>`);
    };
    addControl('<i class="bi bi-chevron-left"></i>', currentPage - 1, currentPage === 1, false, "Previous page");
    for (let page = 1; page <= pageCount; page += 1) addControl(String(page), page, false, page === currentPage, `Page ${page}`);
    addControl('Next <i class="bi bi-arrow-right"></i>', currentPage + 1, currentPage === pageCount, false, "Next page");
    pagination.querySelector(".pagination")?.replaceChildren();
    const list = pagination.querySelector(".pagination");
    if (list) list.innerHTML = items.join("");
  }

  function onFilterClick(event) {
    const button = event.target.closest("[data-article-filter]");
    const categoryLink = event.target.closest("[data-category-jump]");
    if (!button && !categoryLink) return;
    event.preventDefault();
    event.stopPropagation();
    activeCategory = button?.dataset.articleFilter || categoryLink.dataset.categoryJump;
    currentPage = 1;
    root.querySelectorAll("[data-article-filter]").forEach(filter => {
      const active = filter.dataset.articleFilter === activeCategory;
      filter.classList.toggle("active", active);
      filter.setAttribute("aria-pressed", String(active));
    });
    render();
  }
  function onSearchInput(event) {
    if (event.target !== search) return;
    event.stopPropagation();
    query = search.value.toLowerCase().trim();
    currentPage = 1;
    render();
  }
  function onPaginationClick(event) {
    const button = event.target.closest("[data-article-page]");
    if (!button || button.disabled) return;
    event.preventDefault();
    currentPage = Number(button.dataset.articlePage);
    render();
  }
  root.addEventListener("click", onFilterClick);
  search?.addEventListener("input", onSearchInput);
  pagination.addEventListener("click", onPaginationClick);
  render();
  if (location.hash === "#articleGrid") requestAnimationFrame(() => grid.scrollIntoView({ block: "center" }));
  return () => {
    root.removeEventListener("click", onFilterClick);
    search?.removeEventListener("input", onSearchInput);
    pagination.removeEventListener("click", onPaginationClick);
  };
}
function animateStats(root) {
  statsAnimationTimers.forEach(timer => window.clearInterval(timer));
  statsAnimationTimers.clear();
  if (statsVisibilityHandler) {
    window.removeEventListener("scroll", statsVisibilityHandler);
    window.removeEventListener("resize", statsVisibilityHandler);
    statsVisibilityHandler = null;
  }
  const counters = root.querySelectorAll("[data-counter-target]");
  if (!counters.length) return;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderFinal = counter => {
    const decimals = Number(counter.dataset.counterDecimals || 0);
    counter.textContent = `${new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Number(counter.dataset.counterTarget))}${counter.dataset.counterSuffix || ""}`;
  };
  const runCounter = counter => {
    if (counter.dataset.counterStarted) return;
    counter.dataset.counterStarted = "true";
    if (reducedMotion) {
      renderFinal(counter);
      return;
    }
    const target = Number(counter.dataset.counterTarget);
    const decimals = Number(counter.dataset.counterDecimals || 0);
    const suffix = counter.dataset.counterSuffix || "";
    const duration = 1500;
    const start = performance.now();
    const timer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / duration);
      const eased = 1 - (1 - progress) ** 4;
      const value = target * eased;
      counter.textContent = `${new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(progress === 1 ? target : Number(value.toFixed(decimals)))}${suffix}`;
      if (progress === 1) {
        window.clearInterval(timer);
        statsAnimationTimers.delete(timer);
      }
    }, 16);
    statsAnimationTimers.add(timer);
  };
  if (reducedMotion) {
    counters.forEach(runCounter);
    return;
  }
  statsVisibilityHandler = () => {
    counters.forEach(counter => {
      if (counter.dataset.counterStarted) return;
      const bounds = counter.getBoundingClientRect();
      if (bounds.top <= window.innerHeight * .9 && bounds.bottom >= 0) runCounter(counter);
    });
  };
  window.addEventListener("scroll", statsVisibilityHandler, { passive: true });
  window.addEventListener("resize", statsVisibilityHandler);
  statsVisibilityHandler();
}
function cookieConsentTemplateLegacy() {
  return `<div class="cookie-consent" id="cookieConsent" hidden aria-hidden="true"><section class="cookie-consent-dialog" role="dialog" aria-modal="true" aria-labelledby="cookieConsentTitle" tabindex="-1"><div class="cookie-consent-icon"><i class="bi bi-shield-lock" aria-hidden="true"></i></div><p class="eyebrow">A little note about privacy</p><h2 id="cookieConsentTitle">Your privacy matters.</h2><p class="cookie-consent-copy">We use essential storage to make this site work. With your permission, we’d also like to save optional analytics and marketing preferences on this device.</p><div class="cookie-consent-actions" data-cookie-actions><button class="btn btn-outline-navy" type="button" data-cookie-choice="necessary">Only necessary</button><button class="btn btn-outline-navy" type="button" data-cookie-manage>Choose settings</button><button class="btn btn-primary-navy" type="button" data-cookie-choice="all">Accept all</button></div><form class="cookie-settings" data-cookie-settings hidden><div class="cookie-setting-row"><div><strong>Essential</strong><small>Required for basic site operation; always active.</small></div><input class="form-check-input" type="checkbox" checked disabled aria-label="Essential storage always active"></div><label class="cookie-setting-row" for="cookieConsentAnalytics"><span><strong>Analytics</strong><small>Help us understand how the site is used.</small></span><input class="form-check-input" type="checkbox" id="cookieConsentAnalytics"></label><label class="cookie-setting-row" for="cookieConsentMarketing"><span><strong>Marketing</strong><small>Help measure promotions and campaigns.</small></span><input class="form-check-input" type="checkbox" id="cookieConsentMarketing"></label><div class="cookie-consent-actions"><button class="btn btn-outline-navy" type="button" data-cookie-back>Back</button><button class="btn btn-primary-navy" type="submit">Save choices</button></div></form><p class="cookie-consent-footnote">You can change your choice later on our <a href="cookie-policy.html">Cookie policy</a> page.</p></section></div>`;
}
function setupCookieConsentLegacy() {
  if (!document.querySelector("#cookieConsent")) document.body.insertAdjacentHTML("beforeend", cookieConsentTemplate());
  const overlay = document.querySelector("#cookieConsent");
  const dialog = overlay.querySelector(".cookie-consent-dialog");
  const summaryActions = overlay.querySelector("[data-cookie-actions]");
  const settings = overlay.querySelector("[data-cookie-settings]");
  const analytics = overlay.querySelector("#cookieConsentAnalytics");
  const marketing = overlay.querySelector("#cookieConsentMarketing");
  const consentKey = "trekking-cookie-consent";
  let closeTimer = 0;
  let focusReturn = null;

  function close() {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cookie-consent-open");
    closeTimer = window.setTimeout(() => { overlay.hidden = true; }, 220);
    focusReturn?.focus();
  }
  function saveConsent(allowOptional) {
    sitePreferences.setItem("trekking-cookie-analytics", String(allowOptional && analytics.checked));
    sitePreferences.setItem("trekking-cookie-marketing", String(allowOptional && marketing.checked));
    sitePreferences.setItem(consentKey, "saved");
    close();
  }
  function openSettings() {
    analytics.checked = sitePreferences.getItem("trekking-cookie-analytics") === "true";
    marketing.checked = sitePreferences.getItem("trekking-cookie-marketing") === "true";
    summaryActions.hidden = true;
    settings.hidden = false;
    analytics.focus();
  }
  function handleClick(event) {
    const choice = event.target.closest("[data-cookie-choice]");
    if (choice) {
      const acceptAll = choice.dataset.cookieChoice === "all";
      if (acceptAll) {
        analytics.checked = true;
        marketing.checked = true;
        saveConsent(true);
      } else saveConsent(false);
      return;
    }
    if (event.target.closest("[data-cookie-manage]")) {
      openSettings();
      return;
    }
    if (event.target.closest("[data-cookie-back]")) {
      settings.hidden = true;
      summaryActions.hidden = false;
    }
  }
  function handleSubmit(event) {
    if (!event.target.matches("[data-cookie-settings]")) return;
    event.preventDefault();
    saveConsent(true);
  }
  function handleKeydown(event) {
    if (overlay.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      settings.hidden ? saveConsent(false) : close();
    } else if (event.key === "Tab") {
      const focusable = [...dialog.querySelectorAll("button:not([hidden]), input:not([disabled]):not([hidden]), a[href]")].filter(element => !element.closest("[hidden]"));
      if (event.shiftKey && (document.activeElement === dialog || document.activeElement === focusable[0])) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && (document.activeElement === dialog || document.activeElement === focusable.at(-1))) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    }
  }
  overlay.addEventListener("click", handleClick);
  overlay.addEventListener("submit", handleSubmit);
  overlay.addEventListener("keydown", handleKeydown);
  if (sitePreferences.getItem(consentKey) !== "saved") {
    focusReturn = document.activeElement;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("cookie-consent-open");
    requestAnimationFrame(() => overlay.classList.add("is-open"));
    dialog.focus();
  }
  return { close };
}

function tripDetailHref(slug) {
  const existingTripPages = ["sandakphu", "sikkim", "darjeeling", "kashmir", "himachal", "weekend"];
  return existingTripPages.includes(slug) ? routeHref(`trip/${slug}`) : `trip-detail.html?trip=${encodeURIComponent(slug)}`;
}
const journeyEnquiryHref = (kind, slug) => `${routeHref("journey-enquiry")}?${new URLSearchParams({ [kind]: slug })}`;
function escapeHtml(value) {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, character => entities[character]);
}

function updateJourneyEnquiryLinks(root, destination) {
  const legacyLinks = root.querySelectorAll('.journey-card-bottom a[href="/contact"]');
  if (legacyLinks.length) {
    const detailKey = href => {
      const url = parseUrl(href, location.href);
      return url?.origin === location.origin ? url.pathname.replace(/\.html$/, "") + url.search : "";
    };
    const tripByLink = new Map(trips.map(trip => [detailKey(tripDetailHref(trip.slug)), trip]));
    for (const link of legacyLinks) {
      const detailLink = link.closest(".journey-card")?.querySelector("a.journey-card-image, h3 a");
      const trip = detailLink && tripByLink.get(detailKey(detailLink.href));
      if (!trip) continue;
      link.href = journeyEnquiryHref("trip", trip.slug);
      link.setAttribute("aria-label", `Ask us about ${trip.title}`);
    }
  }
  if (destination && !root.querySelector("[data-destination-enquiry]")) {
    const overview = root.querySelector(".feature-split > div:first-child") || root.querySelector(".page-hero > .container");
    overview?.insertAdjacentHTML("beforeend", `<div class="mt-3"><a class="btn btn-outline-navy" data-destination-enquiry href="${journeyEnquiryHref("destination", destination.slug)}">Enquire about ${escapeHtml(destination.title)} <i class="bi bi-arrow-right ms-2" aria-hidden="true"></i></a></div>`);
  }
  if (destination && !root.querySelector("[data-destination-hotels-link]")) {
    const overview = root.querySelector(".feature-split > div:first-child") || root.querySelector(".page-hero > .container") || root;
    overview.insertAdjacentHTML("beforeend", `<div class="mt-3"><a class="btn btn-outline-navy" data-destination-hotels-link href="${routeHref(`hotels/${destination.slug}`)}"><i class="bi bi-building me-2" aria-hidden="true"></i>Hotels and stays in ${escapeHtml(destination.title)}</a></div>`);
  }
}
function tripCard(trip) {
  const detailHref = tripDetailHref(trip.slug);
  return `<article class="journey-card"><a class="journey-card-image" href="${detailHref}">${image(trip.image, trip.title)}<span class="journey-badge">${trip.badge}</span></a><div class="journey-card-body"><div class="journey-card-meta"><span><i class="bi bi-geo-alt"></i>${trip.region}</span><span>${trip.category}</span></div><h3><a href="${detailHref}">${trip.title}</a></h3><p>${trip.description}</p><div class="journey-card-bottom"><div><small>Current dates and price</small><br><strong>Confirm by enquiry</strong></div><a class="text-link" href="${journeyEnquiryHref("trip", trip.slug)}" aria-label="Ask us about ${escapeHtml(trip.title)}">Ask us <i class="bi bi-arrow-right"></i></a></div></div></article>`;
}
function noResultsMarkup(message, hidden = false) {
  return `<div class="content-panel no-results-message text-center py-5" role="status"${hidden ? " hidden" : ""}><span class="no-results-icon"><i class="bi bi-search" aria-hidden="true"></i></span><h2 class="h4">No results found</h2><p class="mb-0">${message}</p></div>`;
}
function articleCard(article) {
  const heading = article === articles[0] ? `<a href="#/blog/article">${article.title}</a>` : article.title;
  return `<article class="blog-card">${image(article.image, article.title)}<span class="blog-category">${article.category}</span><h3>${heading}</h3><p>${article.excerpt}</p><div class="blog-meta">${article.author} <span class="mx-1">·</span> ${article.read}</div></article>`;
}
const articleNoteHref = article => `${routeHref("blog")}?q=${encodeURIComponent(article.title)}#articleGrid`;
function footerTemplate() {
  return `<div class="site-footer"><div class="footer-main"><div class="container"><div class="row g-4"><div class="col-lg-4 col-md-6 footer-brand"><a href="#/"><img src="/api/site-assets/logo.svg" alt="TREKKING"></a><p>Thoughtful journeys for people who want to feel a place, not just see it. Come find your own way into the mountains.</p><div class="footer-socials"><a href="https://instagram.com" aria-label="Instagram"><i class="bi bi-instagram"></i></a><a href="https://facebook.com" aria-label="Facebook"><i class="bi bi-facebook"></i></a><a href="https://youtube.com" aria-label="YouTube"><i class="bi bi-youtube"></i></a></div></div><div class="col-6 col-lg-2 col-md-3 footer-column"><h3>Explore</h3><a href="#/">Home</a><a href="#/about">About us</a><a href="#/destinations">Destinations</a><a href="#/packages">Tour packages</a><a href="#/blog">Journal</a><a href="#/contact">Contact</a><a href="#/gallery">Gallery</a><a href="#/community-photos">Traveller photos</a></div><div class="col-6 col-lg-2 col-md-3 footer-column"><h3>Popular places</h3><a href="#/destination/sandakphu">Sandakphu</a><a href="#/destination/darjeeling">Darjeeling</a><a href="#/destination/sikkim">Sikkim</a><a href="#/destination/kashmir">Kashmir</a><a href="#/destination/himachal">Himachal Pradesh</a><a href="#/departures">Upcoming departures</a></div><div class="col-lg-4 col-md-6 footer-column"><h3>Here to help</h3><p><i class="bi bi-telephone"></i>+91 12345 67890</p><p><i class="bi bi-envelope" aria-hidden="true"></i>${bookingEmailLink}</p><p><i class="bi bi-whatsapp"></i>WhatsApp us</p><p><i class="bi bi-geo-alt"></i>Office address — add your business address</p><a href="#/reviews">Traveller reviews</a><a href="#/faq">FAQs</a></div></div></div></div><div class="footer-bottom"><div class="container"><p>© ${new Date().getFullYear()} TREKKING. Explore More. Experience Life.</p><div class="footer-legal"><a href="#/legal/privacy">Privacy</a><a href="#/legal/terms">Terms</a><a href="#/legal/cancellation">Cancellations</a><a href="#/legal/disclaimer">Disclaimer</a><a href="#/legal/cookies">Cookies</a><a href="#/faq">FAQs</a></div></div></div></div>`;
}
function homeDestinationSlider() {
  return `<section class="home-hero-slider" aria-label="Featured destinations">
    <div class="home-hero-track" id="home-destination-track">
      ${destinations.map(destination => `<a class="home-hero-feature" href="#/destination/${destination.slug}">
        <img src="${escapeHtml(resolveSiteAsset(destination.image))}" alt="" width="72" height="60" loading="lazy" decoding="async">
        <span><small>${destination.sub}</small><strong>${destination.title}</strong></span>
      </a>`).join("")}
    </div>
    <div class="home-hero-slider-actions" hidden>
      <button type="button" class="home-hero-next" aria-label="Show next destination" aria-controls="home-destination-track"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
      <button type="button" class="home-hero-playback" aria-label="Pause automatic sliding" aria-controls="home-destination-track"><i class="bi bi-pause-fill" aria-hidden="true"></i></button>
    </div>
  </section>`;
}

const tripGuidePrompts = [
  { icon: "signpost-split", label: "Compare treks", question: "Compare Sandakphu and Himachal treks for a first-time Himalayan trekker." },
  { icon: "backpack", label: "Packing tips", question: "What should I pack for a Himalayan trek?" },
  { icon: "calendar3", label: "Weekend ideas", question: "Suggest a relaxed weekend trip from your current journeys." }
];

function tripGuidePromptButtons() {
  return tripGuidePrompts.map(({ icon, label, question }) => `<button type="button" data-ai-prompt="${question}"><i class="bi bi-${icon}" aria-hidden="true"></i>${label}</button>`).join("");
}

const siteSearchPageAliases = {
  home: "homepage start journey finder",
  about: "about us company team local guides",
  "blog/article": "first trek beginner preparation trail advice",
  booking: "book now reserve reservation booking form",
  contact: "contact us support help enquiry email",
  departures: "upcoming departures dates next trips",
  faq: "frequently asked questions help trip planning",
  gallery: "images pictures photos photographs landscapes",
  "community-photos": "traveller travel community photos member gallery upload",
  packages: "tour packages all journeys tours",
  planner: "plan your trip trip planner itinerary enquiry",
  "legal/cancellation": "cancel a trip refund cancellation refund policy",
  "legal/cookies": "cookie settings tracking preferences",
  "legal/privacy": "personal data privacy policy",
  "weekend-trips": "weekend escapes getaways short trips"
};
const siteSearchSectionAliases = {
  "pack with purpose": "packing tips checklist what to bring what to pack essentials layers equipment"
};
const siteSearchStopWords = new Set("a an about and are at can could do find for from go how i if in is it me my of on or open please show some such take tell that the there this to was what when where which who will with would you your".split(" "));
const siteSearchIcons = {
  Page: "file-earmark-text", Section: "list-ul", Destination: "geo-alt", Trip: "signpost-split",
  Article: "journal-text", Product: "bag", Image: "image", Hotel: "building", Video: "play-circle"
};
const siteSearchShortcuts = ["/destinations", "/tour-packages", "/shop", "/gallery", "/trip-planner", "/contact"];
const siteSearchExtraPages = [
  ["shop", "Gear Shop", "Shop outdoor equipment, hiking gear, trekking clothing, boots, packs and camping essentials."],
  ["support-chat", "Live support chat", "Sign in to contact the trip team through private live support."],
  ["trip-results", "Find a journey", "Browse and search trips by destination, season and travel style."],
  ["journey-enquiry", "Journey enquiry", "Ask about a route, travel dates, current prices and trip inclusions."],
  ["confirmation", "Booking status", "Open a booking from your account to check its status or payment."]
];

const cleanSearchText = text => (text || "").replace(/\s+/g, " ").trim();
const normalizeSiteSearch = text => cleanSearchText(text).normalize("NFKD").replace(/\p{M}|['’]/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const siteSearchSlug = title => normalizeSiteSearch(title).replaceAll(" ", "-").slice(0, 100);

function siteSearchHeadings(root) {
  const ids = new Set([...root.querySelectorAll("[id]")].map(element => element.id));
  return [...root.querySelectorAll("h2, h3, h4")].filter(heading => !heading.closest(
    "[hidden], [data-feature-off], [aria-hidden='true'], .journey-card, .blog-card, .region-card, .swiper-slide"
  )).flatMap(heading => {
    const title = cleanSearchText(heading.textContent);
    const slug = siteSearchSlug(title);
    if (!slug) return [];
    if (!heading.id) {
      heading.id = `section-${slug}`;
      for (let count = 2; ids.has(heading.id); count++) heading.id = `section-${slug}-${count}`;
      ids.add(heading.id);
    }
    const group = heading.closest(".accordion-item, .section-heading");
    const sibling = heading.nextElementSibling;
    const summary = group?.querySelector(".accordion-body, p") || (sibling?.matches("p, ul, ol") ? sibling : null);
    return [{ title, id: heading.id, excerpt: cleanSearchText(summary?.textContent).slice(0, 300) }];
  });
}

function siteSearchAsset(source, kind = "image") {
  if (!source) return null;
  const url = parseUrl(resolveSiteAsset(source), `${location.origin}/`);
  const asset = url?.origin === location.origin && /^\/(?:images|api\/site-assets)\/([a-z0-9_.-]+)$/i.exec(url.pathname);
  const extension = kind === "video" ? /\.mp4$/i : /\.(?:jpe?g|png|webp|svg|avif|gif|ico)$/i;
  return asset && extension.test(asset[1]) ? { key: asset[1], href: url.pathname + url.search } : null;
}

function buildSiteSearchIndex(gear = {}, hotelListings = []) {
  const entries = [];
  const images = new Map();
  const template = document.createElement("template");
  const mediaWords = "image images photo photos photograph picture pictures";

  function addImage(source, { title, parent, excerpt = "", aliases = "" } = {}) {
    const asset = siteSearchAsset(source);
    if (!asset) return;
    const filename = asset.key.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    const previous = images.get(asset.key);
    if (previous) {
      previous.aliases += ` ${title || ""} ${parent || ""} ${aliases}`;
      return;
    }
    images.set(asset.key, {
      title: title || filename.replace(/^\p{L}/u, letter => letter.toUpperCase()),
      type: "Image", href: asset.href, thumbnail: asset.href, parent: parent || "Site images", excerpt,
      aliases: `${mediaWords} ${filename} ${parent || ""} ${aliases}`
    });
  }

  function addPage({ path, title, type = "Page", href = routeHref(path), html, aliases = "", prepare }) {
    const root = path === "" ? main : template.content;
    if (root !== main) {
      template.innerHTML = html;
      prepare?.(root);
      hideInactiveFeatures(root);
    }
    const heading = cleanSearchText(root.querySelector("h1")?.textContent);
    const excerpt = cleanSearchText(root.querySelector(".page-hero p, .gallery-hero-copy p, .hero-copy")?.textContent);
    entries.push({ title, type, href, excerpt, aliases: `${aliases} ${heading} ${href.replace(/[^a-zA-Z0-9]+/g, " ")}` });
    const seenTitles = new Set([normalizeSiteSearch(title), normalizeSiteSearch(heading)]);
    siteSearchHeadings(root).forEach(section => {
      const sectionTitle = normalizeSiteSearch(section.title);
      if (seenTitles.has(sectionTitle)) return;
      seenTitles.add(sectionTitle);
      entries.push({
        title: section.title,
        type: "Section",
        parent: title,
        href: `${href}#${encodeURIComponent(section.id)}`,
        excerpt: section.excerpt,
        aliases: `${title} ${aliases} ${siteSearchSectionAliases[sectionTitle] || ""}`
      });
    });
    root.querySelectorAll("img[src][alt]").forEach(img => {
      if (!img.alt || img.closest("[hidden], [data-feature-off], [aria-hidden='true']")) return;
      addImage(img.getAttribute("src"), { title: img.alt, parent: title });
    });
    const hero = root.querySelector(".page-hero")?.style.getPropertyValue("--page-image");
    const heroSource = hero?.match(/^url\((["']?)(.+?)\1\)$/)?.[2];
    addImage(heroSource, { title: `${title} cover image`, parent: title });
  }

  if (pageFeatureOn("gallery")) {
    const gallery = document.createElement("template");
    gallery.innerHTML = sitePageOverrides.get("gallery") || galleryPage();
    for (const card of gallery.content.querySelectorAll("[data-gallery-index]")) {
      const image = card.querySelector("img");
      const title = cleanSearchText(card.querySelector(".gallery-card-title")?.textContent);
      if (title) addImage(image?.getAttribute("src"), { title, parent: card.dataset.galleryRegion || "Gallery", excerpt: image?.alt, aliases: "gallery" });
    }
  }

  for (const product of gear.gearProducts ?? []) {
    const href = `/shop?${new URLSearchParams({ product: product.id })}`;
    const category = gear.gearCategories.find(item => item.id === product.category)?.name ?? "";
    const department = gear.gearDepartments?.find(item => item.id === product.department)?.name ?? "";
    const aliases = `gear shop equipment ${category} ${department} ${product.color} ${product.spec} ${product.sizes.join(" ")} ${product.colours?.map(colour => colour.name).join(" ") || ""}`;
    const thumbnail = siteSearchAsset(product.image)?.href;
    const [bestFor = "", featureDetails = ""] = product.details ?? [];
    entries.push({ title: product.name, href, type: "Product", parent: category, thumbnail, excerpt: `${product.description} ${bestFor}`, aliases });
    entries.push({ title: "Product details", href: `${href}#gear-detail-title`, type: "Section", parent: product.name, excerpt: featureDetails, aliases: product.name });
    entries.push({ title: "Customer reviews", href: `${href}#gear-reviews-title`, type: "Section", parent: product.name, aliases: `${product.name} product rating stars` });
    addImage(product.image, { title: `${product.name} photo`, parent: "Gear Shop", aliases });
  }
  entries.push({ title: "Shopping cart", href: "/shop?view=cart", type: "Page", parent: "Gear Shop", aliases: "basket bag checkout" });
  for (const category of gear.gearCategories ?? []) {
    entries.push({ title: category.name, href: `/shop?${new URLSearchParams({ category: category.id })}#gear-products`,
      type: "Section", parent: "Gear Shop", aliases: `shop gear equipment ${category.id}` });
  }
  for (const department of gear.gearDepartments ?? []) {
    entries.push({ title: `Shop ${department.name}`, href: `/shop?${new URLSearchParams({ department: department.id })}#gear-products`,
      type: "Section", parent: "Gear Shop", aliases: `${department.name} shop outdoor trekking clothing equipment` });
  }

  const excludedPages = new Set(["site-footer", "reset-password", "payment-success", "payment-failed"]);
  for (const [key, label] of cmsPages) {
    if (excludedPages.has(key) || !pageFeatureOn(key) || /^(?:destination|trip)\//.test(key)) continue;
    const path = key === "home" ? "" : key;
    let html = path ? sitePageOverrides.get(key) || publicPageMarkup(path) : "";
    if (path === "about") html += aboutFieldNotesSection();
    if (path && !html) continue;
    const title = { "community-photos": "Traveller photos" }[key] || (key === "blog/article" ? articles[0].title : label);
    addPage({ path, title, type: key === "blog/article" ? "Article" : "Page", html, aliases: siteSearchPageAliases[key] });
  }
  for (const [path, title, excerpt] of siteSearchExtraPages) {
    if (pageFeatureOn(path)) entries.push({ title, href: routeHref(path), type: "Page", excerpt, aliases: excerpt });
  }
  if (pageFeatureOn("journey-enquiry")) {
    for (const destination of destinations) {
      entries.push({ title: `Enquire about ${destination.title}`, href: journeyEnquiryHref("destination", destination.slug),
        type: "Page", parent: "Journey enquiry", aliases: "ask trip contact dates price" });
    }
  }
  for (const destination of pageFeatureOn("destination") ? destinations : []) {
    const path = `destination/${destination.slug}`;
    addPage({ path, type: "Destination", title: destination.title, aliases: destination.sub, html: sitePageOverrides.get(path) || destinationDetail(destination.slug) });
    if (featureOn("DESTINATION_WEATHER")) {
      entries.push({ title: `${destination.title} weather`, href: `${routeHref(path)}#destination-weather`, type: "Section",
        parent: destination.title, aliases: "current live weather forecast temperature wind conditions" });
    }
    if (pageFeatureOn("hotels")) {
      addPage({ path: `hotels/${destination.slug}`, title: `Hotels and stays in ${destination.title}`, html: destinationHotelsPage(destination),
        aliases: `hotel lodging accommodation lodge resort homestay ${destination.title}` });
    }
  }
  for (const { destination, hotels } of hotelListings) {
    for (const hotel of hotels) {
      const href = `${routeHref(`hotels/${destination.slug}`)}#${hotelSectionId(hotel)}`;
      entries.push({ title: hotel.name, type: "Hotel", parent: destination.title, href,
        aliases: `hotel stay lodging accommodation ${destination.title}`, excerpt: hotel.address });
      const photo = parseUrl(hotel.imageUrl);
      if (photo?.protocol === "https:") {
        entries.push({ title: `${hotel.name} photo`, type: "Image", parent: destination.title, href, thumbnail: photo.href,
          aliases: `${mediaWords} hotel ${destination.title}`, excerpt: hotel.address });
      }
    }
  }
  for (const trip of pageFeatureOn("trip") ? trips : []) {
    const path = `trip/${trip.slug}`;
    addPage({ path, type: "Trip", title: trip.title, href: tripDetailHref(trip.slug), aliases: `${trip.region} ${trip.category} ${trip.level} ${trip.styles?.join(" ") ?? ""}`,
      html: sitePageOverrides.get(path) || tripDetail(trip.slug), prepare: root => finalizeTripDetail(root, trip) });
  }
  for (const article of pageFeatureOn("blog") ? articles.slice(1) : []) {
    entries.push({ title: article.title, type: "Article", href: articleNoteHref(article), excerpt: article.excerpt, aliases: article.category });
    addImage(article.image, { title: `${article.title} photo`, parent: "Journal" });
  }
  if (featureOn("HOME_STORY_FILM")) {
    const film = siteSearchAsset(heroFilmSource, "video");
    if (film) entries.push({ title: "TREKKING film", type: "Video", parent: "Home page", href: film.href, aliases: "watch film cinematic video mountains story" });
  }
  for (const source of [...bundledMedia, ...Object.keys(siteAssetUrls)]) addImage(source);
  entries.push(...images.values());

  return entries.map(entry => ({
    ...entry,
    searchableTitle: normalizeSiteSearch(entry.title),
    titleWords: new Set(normalizeSiteSearch(entry.title).split(" ")),
    aliasWords: new Set(normalizeSiteSearch(`${entry.aliases || ""} ${entry.type}`).split(" ")),
    contextWords: new Set(normalizeSiteSearch(entry.excerpt).split(" "))
  }));
}

function rankSiteSearch(index, question, limit = 10) {
  const query = normalizeSiteSearch(question);
  if (!query) return [];
  const words = [...new Set(query.split(" "))];
  const keywords = words.filter(word => !siteSearchStopWords.has(word));
  const terms = keywords.length ? keywords : words;
  const imageQuery = terms.some(term => /^(?:images?|photos?|pictures?|photographs?)$/.test(term));
  return index.map(entry => {
    let score = 0;
    let matches = 0;
    for (const term of terms) {
      const singular = term.length > 3 && term.endsWith("s") ? term.slice(0, -1) : term;
      const matchesTerm = set => set.has(term) || set.has(singular);
      let weight = 0;
      if (matchesTerm(entry.titleWords)) weight = 12;
      else if (term.length >= 2 && [...entry.titleWords].some(word => word.startsWith(term))) weight = 8;
      else if (matchesTerm(entry.aliasWords)) weight = entry.type === "Section" ? 3 : 6;
      else if (term.length >= 3 && matchesTerm(entry.contextWords)) weight = 2;
      if (weight > 0) matches++;
      score += weight;
    }
    if (entry.searchableTitle === query) score += 100;
    else if (entry.searchableTitle.startsWith(query)) score += 32;
    else if (entry.searchableTitle.includes(query)) score += 16;
    if (matches === terms.length && terms.length > 1) score += 18;
    if (imageQuery && entry.type === "Image" && matches) score += 10;
    return { entry, score, matches };
  }).filter(result => result.matches >= Math.ceil(terms.length / 2) || result.score >= 32)
    .sort((a, b) => b.matches - a.matches || b.score - a.score || Number(a.entry.type === "Section") - Number(b.entry.type === "Section"))
    .slice(0, limit)
    .map(({ entry }) => entry);
}

function setupTripGuideSearch(form) {
  const input = form.elements.message;
  const popup = form.querySelector(".trip-guide-dropdown");
  const options = popup.querySelector("[role='listbox']");
  const empty = popup.querySelector(".trip-guide-no-results");
  const status = form.querySelector(".trip-guide-search-status");
  const inputRow = form.querySelector(".trip-guide-input-row");
  const header = document.querySelector(".site-header");
  const mobileTabs = document.querySelector(".app-tabbar");
  const viewport = window.visualViewport;
  const events = new AbortController();
  const hotelListings = new Map();
  let index;
  let gear;
  let refreshFrame;
  let matches = [];
  let active = -1;

  function close() {
    popup.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }

  function fitPopup() {
    if (popup.hidden) return;
    const { top, bottom } = inputRow.getBoundingClientRect();
    const viewportTop = viewport?.offsetTop ?? 0;
    const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
    const visibleTop = Math.max(viewportTop, header?.getBoundingClientRect().bottom ?? 0);
    const tabBarTop = mobileTabs?.getClientRects().length ? mobileTabs.getBoundingClientRect().top : viewportBottom;
    const roomBelow = Math.min(viewportBottom, tabBarTop) - bottom;
    const roomAbove = top - visibleTop;
    const opensUp = roomBelow < 200 && roomAbove > roomBelow;
    popup.classList.toggle("opens-up", opensUp);
    popup.style.setProperty("--trip-guide-results-height", `${Math.max(64, (opensUp ? roomAbove : roomBelow) - 66)}px`);
  }

  function refreshIndex() {
    if (events.signal.aborted) return;
    index = null;
    if (popup.hidden || refreshFrame !== undefined) return;
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = undefined;
      if (!popup.hidden) update(true);
    });
  }

  function loadHotels() {
    if (!pageFeatureOn("hotels")) return;
    for (const destination of destinations) {
      if (hotelListings.has(destination.slug)) continue;
      hotelListings.set(destination.slug, { destination, hotels: [] });
      getDestinationHotels(destination.slug).then(hotels => {
        hotelListings.set(destination.slug, { destination, hotels });
        if (hotels.length) refreshIndex();
      }).catch(() => hotelListings.delete(destination.slug));
    }
  }

  function searchIndex() {
    return index ||= buildSiteSearchIndex(gear, destinations.flatMap(({ slug }) => hotelListings.get(slug) ?? []));
  }

  import("./shop-catalog.js").then(catalog => {
    gear = catalog;
    refreshIndex();
  }).catch(() => {});

  function update(keepSelection = false) {
    const query = input.value.trim();
    const previous = keepSelection === true ? matches[active] : undefined;
    const entries = searchIndex();
    matches = query ? rankSiteSearch(entries, query) : siteSearchShortcuts.flatMap(href => entries.find(entry => entry.href === href) ?? []);
    active = previous ? matches.findIndex(({ href, type }) => href === previous.href && type === previous.type) : -1;
    const links = matches.map(({ title, type, parent, href, thumbnail }, position) => {
      const link = document.createElement("a");
      link.href = href;
      link.tabIndex = -1;
      link.id = `tripGuideResult-${position}`;
      link.setAttribute("role", "option");
      link.setAttribute("aria-selected", String(position === active));
      link.className = "trip-guide-result";
      link.innerHTML = `<i class="bi bi-${siteSearchIcons[type]}" aria-hidden="true"></i><span><strong></strong><small></small></span>`;
      if (thumbnail) {
        const image = document.createElement("img");
        image.className = "trip-guide-thumbnail";
        image.alt = "";
        image.width = image.height = 36;
        image.loading = "lazy";
        image.referrerPolicy = "no-referrer";
        image.addEventListener("error", () => image.remove(), { once: true });
        image.src = thumbnail;
        link.prepend(image);
      }
      link.querySelector("strong").textContent = title;
      link.querySelector("small").textContent = parent ? `${type} · ${parent}` : type;
      return link;
    });
    options.replaceChildren(...links);
    if (active >= 0) input.setAttribute("aria-activedescendant", links[active].id);
    else input.removeAttribute("aria-activedescendant");
    empty.hidden = matches.length > 0;
    popup.querySelector(".trip-guide-ask-option").hidden = !query;
    popup.hidden = false;
    fitPopup();
    input.setAttribute("aria-expanded", "true");
    status.textContent = matches.length ? `${matches.length} site suggestions available. Use the arrow keys to browse.` : "No site results. Ask AI to search by meaning.";
  }

  input.addEventListener("focus", () => { update(); loadHotels(); });
  input.addEventListener("pointerdown", () => { if (popup.hidden) update(); });
  input.addEventListener("input", event => { if (!event.isComposing) update(); });
  input.addEventListener("compositionend", update);
  input.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "Escape" && !popup.hidden) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (popup.hidden) update();
      if (!matches.length) return;
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      active = active < 0 && direction < 0 ? matches.length - 1 : (active + direction + matches.length) % matches.length;
      [...options.children].forEach((option, position) => option.setAttribute("aria-selected", String(position === active)));
      const option = options.children[active];
      input.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && !popup.hidden && (active >= 0 || (input.value.trim() && matches.length))) {
      event.preventDefault();
      options.children[Math.max(0, active)].click();
    }
  });
  form.addEventListener("focusout", event => {
    if (event.relatedTarget && !form.contains(event.relatedTarget)) close();
  });
  options.addEventListener("click", event => {
    if (event.target.closest(".trip-guide-result")) close();
  });
  window.addEventListener("trekking-site-content", () => {
    refreshIndex();
    if (!popup.hidden) loadHotels();
  }, { signal: events.signal });
  window.addEventListener("resize", fitPopup, { signal: events.signal });
  window.addEventListener("scroll", fitPopup, { signal: events.signal, passive: true });
  viewport?.addEventListener("resize", fitPopup, { signal: events.signal });
  viewport?.addEventListener("scroll", fitPopup, { signal: events.signal });
  document.addEventListener("pointerdown", event => {
    if (!form.contains(event.target)) close();
  }, { signal: events.signal });
  form.addEventListener("reset", close);
  form.addEventListener("submit", close);
  return {
    context(query) {
      const entries = searchIndex();
      return {
        matches: rankSiteSearch(entries, query, 6),
        catalog: entries.filter(entry => !["Section", "Image", "Product", "Hotel"].includes(entry.type)).map(({ title, type }) => `${type}: ${title}`)
      };
    },
    cleanup() {
      events.abort();
      cancelAnimationFrame(refreshFrame);
    }
  };
}

let tripGuideSearch;
const homeRidgePhoto = "/images/sandakphu-ridge-hero.webp";

function enhanceHomeHero() {
  const intro = main.querySelector(".home-hero-intro");
  const slider = main.querySelector(".home-hero-slider");
  if (!intro || !slider) return;

  const preview = document.createElement("div");
  preview.className = "home-hero-preview";
  const landscape = document.createElement("img");
  landscape.className = "home-hero-landscape";
  landscape.alt = "";
  landscape.fetchPriority = "high";
  slider.before(preview);
  preview.append(landscape, slider);

  const track = slider.querySelector(".home-hero-track");
  function showFeaturedLandscape() {
    const index = Math.round(track.scrollLeft / (track.clientWidth || 1));
    const source = track.children[index]?.querySelector("img")?.getAttribute("src");
    const sourceUrl = source && parseUrl(source, location.origin);
    const filename = sourceUrl && siteImagePath.exec(sourceUrl.pathname)?.[1];
    const previewSrc = resolveSiteAsset(filename === "sandakphu-ridge.jpg" ? homeRidgePhoto : source);
    if (previewSrc && landscape.getAttribute("src") !== previewSrc) {
      if (landscape.hasAttribute("src")) landscape.fetchPriority = "auto";
      landscape.src = previewSrc;
    }
  }
  if (track) {
    showFeaturedLandscape();
    track.addEventListener("scroll", showFeaturedLandscape, { passive: true });
  }

  if (featureOn("AI_TRIP_GUIDE")) intro.querySelector(".hero-copy")?.insertAdjacentHTML("afterend", `
    <form class="trip-guide-composer" data-trip-guide-form>
      <label for="tripGuideInput"><span class="trip-guide-symbol"><i class="bi bi-stars" aria-hidden="true"></i></span> Search the site with AI</label>
      <div class="trip-guide-search">
        <div class="trip-guide-input-row">
          <input type="text" name="message" id="tripGuideInput" maxlength="2000" placeholder="Search pages, trips, gear, photos…" autocomplete="off" required role="combobox" aria-autocomplete="list" aria-controls="tripGuideResults" aria-expanded="false">
          <button class="btn btn-primary-navy trip-guide-submit" type="submit" aria-controls="aiChatPanel">Ask AI</button>
        </div>
        <div class="trip-guide-dropdown" hidden>
          <div id="tripGuideResults" role="listbox" aria-label="Site results"></div>
          <p class="trip-guide-no-results" hidden>No matching site results. Try another term or ask AI.</p>
          <button type="submit" class="trip-guide-ask-option"><i class="bi bi-stars" aria-hidden="true"></i> Ask AI about this search <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button>
        </div>
      </div>
      <span class="visually-hidden trip-guide-search-status" role="status"></span>
    </form>
    <div class="trip-guide-prompts" role="group" aria-label="Suggested questions">${tripGuidePromptButtons()}</div>`);
  const form = intro.querySelector("[data-trip-guide-form]");
  if (form) tripGuideSearch = setupTripGuideSearch(form);
}

function homePage() {
  return `<section class="hero home-hero"><div class="container hero-content"><div class="home-hero-intro"><span class="eyebrow">Small-group Himalayan journeys</span><h1>The mountains<br><em>feel like home.</em></h1><p class="hero-copy">Follow high ridgelines, wander tea country, and discover the Himalayas with people who call them home.</p><div class="hero-buttons"><a class="btn btn-primary-navy" href="#/packages">Find your next journey</a><a class="btn btn-quiet" href="#/about"><i class="bi bi-play-circle me-2" aria-hidden="true"></i>Watch the film</a></div></div>${homeDestinationSlider()}</div></section>
  <div class="container hero-search-wrap">
    <form class="hero-search" id="tripSearch">
      <div class="search-field search-field-destination">
        <i class="bi bi-compass" aria-hidden="true"></i>
        <div class="w-100">
          <label for="searchDestination">Where to?</label>
          <select id="searchDestination" name="destination">
            <option value="">All destinations</option>
            ${destinations.map(destination => `<option value="${destination.slug}">${destination.title}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="search-field">
        <i class="bi bi-calendar3" aria-hidden="true"></i>
        <div class="w-100">
          <label for="searchMonth">When?</label>
          <select id="searchMonth" name="season">
            <option value="">Any time</option>
            <option value="oct-dec">October &ndash; December</option>
            <option value="jan-mar">January &ndash; March</option>
            <option value="apr-jun">April &ndash; June</option>
          </select>
        </div>
      </div>
      <div class="search-field">
        <i class="bi bi-people" aria-hidden="true"></i>
        <div class="w-100">
          <label for="searchStyle">Travel style</label>
          <select id="searchStyle" name="style">
            <option value="">Any style</option>
            <option value="Trekking">Trekking</option>
            <option value="Weekend escape">Weekend escape</option>
            <option value="Culture &amp; nature">Culture &amp; nature</option>
          </select>
        </div>
      </div>
      <button class="btn btn-primary-navy" type="submit">Find a journey <i class="bi bi-arrow-right ms-2" aria-hidden="true"></i></button>
    </form>
  </div>
  <section class="section home-destinations"><div class="container"><div class="section-heading-row">${sectionHeading("Somewhere wonderful", "Find your kind of wild", "From high Himalayan ridgelines to tea-scented hill towns, there's a place that will feel like yours.")}<a class="text-link" href="#/destinations">All destinations <i class="bi bi-arrow-right"></i></a></div><div class="home-destination-grid">${destinations.slice(0, 4).map(d => `<a class="region-card" href="#/destination/${d.slug}">${image(d.image, d.title)}<div class="region-card-content"><span class="small">${d.sub}</span><h3>${d.title}</h3></div><i class="bi bi-arrow-up-right region-card-arrow"></i></a>`).join("")}</div></div></section>
  <section class="section section-soft"><div class="container"><div class="section-heading-row">${sectionHeading("The good stuff", "Journeys worth taking", "Made with local knowledge, generous breathing room and a little room for the unexpected.")}<a class="text-link" href="#/packages">View all trips <i class="bi bi-arrow-right"></i></a></div><div class="row g-4">${trips.slice(0, 3).map(t => `<div class="col-md-6 col-lg-4">${tripCard(t)}</div>`).join("")}</div></div></section>
  <section class="section"><div class="container"><div class="feature-split"><div class="feature-image">${image(photo("photo-1500530855697-b586d89ba3ee", 1000), "A peaceful sunrise over the mountains")}${image(photo("photo-1464822759023-fed622ff2c3b", 500), "A mountain trail at sunrise", "image-inset")}<div class="experience-badge"><strong>10+</strong><span>years outside</span></div></div><div class="feature-copy"><span class="eyebrow">Travel with intention</span><h2>More than a trip.<br>A feeling you take home.</h2><p>We believe the best journeys happen when you slow down, meet the people who call a place home, and leave enough space for wonder.</p><p>Our local trip leaders know the quiet trails, the family-run kitchens and the stories behind the view. We'll take care of the details, so you can be where your feet are.</p><div class="feature-list"><div><i class="bi bi-people"></i> Small, thoughtful groups</div><div><i class="bi bi-heart"></i> Locally rooted experiences</div><div><i class="bi bi-shield-check"></i> Considered trip planning</div><div><i class="bi bi-tree"></i> A lighter footprint</div></div><a class="btn btn-primary-navy" href="#/about">A little about us <i class="bi bi-arrow-up-right ms-2"></i></a></div></div><div class="stats-strip"><div class="stat-item"><strong>2,400+</strong><span>happy trail companions</span></div><div class="stat-item"><strong>38</strong><span>carefully made journeys</span></div><div class="stat-item"><strong>12</strong><span>local communities</span></div><div class="stat-item"><strong>4.9/5</strong><span>traveller love</span></div></div></div></section>
  <section class="story-banner"><div class="container"><div><span class="eyebrow">Made for your kind of curious</span><h2>The mountains are calling.<br>Let's make a plan.</h2><p>Tell us what you have in mind. We'll help you find your way there.</p></div><a class="btn btn-light" href="#/planner">Plan a trip with us <i class="bi bi-arrow-up-right ms-2"></i></a></div></section>
  <section class="section section-soft"><div class="container"><div class="section-heading-row">${sectionHeading("From the trail", "A few words from the way", "Real people, fresh air and the memories that have a way of following you home.")}<a class="text-link" href="#/reviews">Read all stories <i class="bi bi-arrow-right"></i></a></div><div class="swiper reviews-swiper"><div class="swiper-wrapper">${[["The kind of trip that makes you breathe differently.", "Maya R.", "Sandakphu trail", 5],["Every detail felt considered, but never over-planned.", "Arjun K.", "Sikkim, slowly", 4.5],["We came as strangers and left with a new favourite place.", "Neha & Dev", "Darjeeling weekend", 4.5]].map((r, i) => `<div class="swiper-slide"><article class="review-card">${ratingStars(r[3])}<blockquote>“${r[0]}”</blockquote><div class="review-person">${image(photo(["photo-1534528741775-53994a69daeb","photo-1500648767791-00dcc994a43e","photo-1531123897727-8f129e1688ce"][i], 100), r[1])}<div><strong>${r[1]}</strong><small>${r[2]}</small></div></div></article></div>`).join("")}</div><div class="swiper-pagination mt-4"></div></div></div></section>
  <section class="section"><div class="container"><div class="section-heading-row">${sectionHeading("Notes from the hills", "Stories for the journey", "A little inspiration, local knowledge and practical notes for wherever the trail takes you next.")}<a class="text-link" href="#/blog">Visit the journal <i class="bi bi-arrow-right"></i></a></div><div class="row g-4">${articles.slice(0, 3).map(a => `<div class="col-md-4">${articleCard(a)}</div>`).join("")}</div><div class="newsletter-box mt-5"><div><h3>A good note, now and then.</h3><p>Fresh trail stories and thoughtful trip ideas. No noise, just the good stuff.</p></div><form class="newsletter-form" data-message="You're on the list. See you out there!"><input type="email" placeholder="Your email address" aria-label="Your email address" required><button class="btn btn-primary-navy" type="submit">Sign me up</button></form></div></div></section>`;
}
const heroFilmSource = "images/cinematic-video.mp4";
const heroFilmPoster = "images/cinematic-video-poster.webp";

function storyFilmTemplate() {
  return `<dialog class="story-film-dialog" id="storyFilmModal" aria-label="TREKKING film">
    <button class="story-film-close" type="button" aria-label="Close film" autofocus><i class="bi bi-x-lg" aria-hidden="true"></i></button>
    <video class="story-film-video" src="${heroFilmSource}" poster="${resolveSiteAsset(heroFilmPoster)}" preload="none" controls playsinline aria-label="TREKKING film"></video>
  </dialog>`;
}

function setupStoryFilm() {
  const hero = main.querySelector(".home-hero");
  const dialog = main.querySelector("#storyFilmModal");
  const trigger = hero?.querySelector(".hero-buttons .btn-quiet");
  if (!hero || !dialog || !trigger) return;

  hero.querySelector(".hero-video")?.remove();
  hero.insertAdjacentHTML("afterbegin", `
    <div class="home-hero-backdrop" aria-hidden="true">
      <video class="hero-video" muted loop playsinline preload="none"></video>
    </div>`);
  const filmActions = document.createElement("div");
  filmActions.className = "home-hero-film-actions";
  trigger.before(filmActions);
  filmActions.append(trigger);
  filmActions.insertAdjacentHTML("beforeend", `
    <button class="btn home-hero-video-toggle" type="button" aria-label="Play background video">
      <i class="bi bi-play-fill" aria-hidden="true"></i>
    </button>`);

  const background = hero.querySelector(".hero-video");
  const toggle = hero.querySelector(".home-hero-video-toggle");
  const film = dialog.querySelector(".story-film-video");
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let resumeBackgroundOnClose = false;
  let autoplayTimer;

  function updateBackgroundControl() {
    const action = background.paused ? "Play" : "Pause";
    toggle.setAttribute("aria-label", `${action} background video`);
    toggle.title = toggle.getAttribute("aria-label");
    toggle.firstElementChild.className = background.paused ? "bi bi-play-fill" : "bi bi-pause-fill";
  }

  function playBackground() {
    if (!background.hasAttribute("src")) background.src = heroFilmSource;
    background.play().catch(updateBackgroundControl);
  }

  function scheduleBackgroundPlayback() {
    window.clearTimeout(autoplayTimer);
    const connection = navigator.connection;
    if (document.readyState !== "complete" || document.hidden || motionPreference.matches || mobileAppMedia.matches
        || connection?.saveData || (connection?.effectiveType && connection.effectiveType !== "4g")) return;
    autoplayTimer = window.setTimeout(() => {
      if (hero.isConnected && !document.hidden && !dialog.open && !background.hasAttribute("src")
          && hero.getBoundingClientRect().bottom > 0) playBackground();
    }, 2500);
  }

  function onMotionChange() {
    if (motionPreference.matches) {
      resumeBackgroundOnClose = false;
      background.pause();
    }
    scheduleBackgroundPlayback();
  }

  background.muted = true;
  background.addEventListener("play", updateBackgroundControl);
  background.addEventListener("pause", updateBackgroundControl);
  background.addEventListener("playing", () => background.classList.add("is-ready"), { once: true });
  background.addEventListener("error", () => {
    background.classList.remove("is-ready");
    toggle.hidden = true;
  });
  toggle.addEventListener("click", () => {
    if (background.paused) playBackground();
    else background.pause();
  });

  trigger.href = heroFilmSource;
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-controls", dialog.id);
  trigger.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    resumeBackgroundOnClose = !background.paused;
    background.pause();
    dialog.showModal();
    document.body.classList.add("story-film-open");
    if (film.currentTime > 0) film.currentTime = 0;
    film.play().catch(() => {});
  });

  dialog.querySelector(".story-film-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    film.pause();
    if (!dialog.isConnected) return;
    document.body.classList.remove("story-film-open");
    if (resumeBackgroundOnClose) playBackground();
  });

  updateBackgroundControl();
  scheduleBackgroundPlayback();
  window.addEventListener("load", scheduleBackgroundPlayback, { once: true });
  document.addEventListener("visibilitychange", scheduleBackgroundPlayback);
  motionPreference.addEventListener("change", onMotionChange);

  return () => {
    window.clearTimeout(autoplayTimer);
    window.removeEventListener("load", scheduleBackgroundPlayback);
    document.removeEventListener("visibilitychange", scheduleBackgroundPlayback);
    motionPreference.removeEventListener("change", onMotionChange);
    background.pause();
    film.pause();
    if (dialog.open) dialog.close();
    document.body.classList.remove("story-film-open");
  };
}
function collectionPage(kind) {
  const isDest = kind === "destinations";
  const isWeekend = kind === "weekend-trips";
  const isTrek = kind === "trekking";
  const title = isDest ? "Places that stay with you" : isWeekend ? "A little escape, a lot of fresh air" : isTrek ? "Find your feet on the trail" : "Journeys worth taking";
  const intro = isDest ? "Thoughtful journeys across the Himalayas and beyond. Start with a place, then let the details fall into place." : isWeekend ? "Short on days, big on fresh air. Find the hill-town weekends and easy escapes waiting just outside your routine." : isTrek ? "Walk a little further, breathe a little deeper. Find a trail that fits your pace and your kind of adventure." : "Small-group trips with a local heartbeat, a little room to roam and all the details thoughtfully taken care of.";
  if (isDest) return `${pageHero(title, intro, photo("photo-1470770841072-f978cf4d019e"))}<section class="page-content"><div class="container"><div class="row g-4 region-row">${destinations.map(d => `<div class="col-6 col-lg-4"><a class="region-card" href="#/destination/${d.slug}">${image(d.image, d.title)}<div class="region-card-content"><span class="small">${d.sub}</span><h3>${d.title}</h3></div><i class="bi bi-arrow-up-right region-card-arrow"></i></a></div>`).join("")}</div></div></section>`;
  const selected = trips.filter(t => isWeekend ? t.category.toLowerCase().includes("weekend") || t.slug === "sikkim" : isTrek ? t.category.toLowerCase().includes("trek") || t.level === "Moderate" : true);
  const collectionImage = isWeekend ? "photo-1483728642387-6c3bdd6c93e5" : isTrek ? "photo-1519681393784-d120267933ba" : "photo-1494783367193-149034c05e8f";
  return `${pageHero(title, intro, photo(collectionImage))}<section class="page-content"><div class="container"><div class="filter-bar"><div class="trip-pace-filters" role="group" aria-label="Filter by pace"><button class="filter-chip active" data-trip-filter="all" aria-pressed="true">All journeys</button><button class="filter-chip" data-trip-filter="Easy" aria-pressed="false">Easy pace</button><button class="filter-chip" data-trip-filter="Moderate" aria-pressed="false">Moderate</button></div><select class="search-input ms-md-auto" id="tripSort" aria-label="Sort journeys"><option value="featured">Recommended order</option><option value="name">Name: A to Z</option></select></div><div class="row g-4" id="tripGrid">${selected.map(t => `<div class="col-md-6 col-lg-4" data-level="${t.level}" data-title="${t.title.toLowerCase()}">${tripCard(t)}</div>`).join("")}</div>${noResultsMarkup("There are no journeys in this collection yet.", Boolean(selected.length))}</div></section>`;
}
function tripSearchResultsPage() {
  const params = new URLSearchParams(location.search);
  const editSearchLink = `index.html${location.search}#tripSearch`;
  const requestedDestination = params.get("destination");
  const destination = destinations.find(item => item.slug === requestedDestination);
  const seasonLabels = { "oct-dec": "October – December", "jan-mar": "January – March", "apr-jun": "April – June" };
  const requestedSeason = params.get("season");
  const season = seasonLabels[requestedSeason] ? { value: requestedSeason, label: seasonLabels[requestedSeason] } : null;
  const styleOptions = ["Trekking", "Weekend escape", "Culture & nature"];
  const requestedStyle = params.get("style");
  const style = styleOptions.includes(requestedStyle) ? requestedStyle : "";
  const hasInvalidFilter = Boolean((requestedDestination && !destination) || (requestedSeason && !season) || (requestedStyle && !style));
  const matches = hasInvalidFilter ? [] : trips.filter(trip =>
    (!destination || trip.destinations.includes(destination.slug))
    && (!season || trip.seasons.includes(season.value))
    && (!style || trip.styles.includes(style))
  );
  const title = destination ? `Journeys in ${destination.title}` : style ? `${style} journeys` : "Find your next journey";
  const filters = [
    destination ? `<span class="tag">Where: ${destination.title}</span>` : "",
    season ? `<span class="tag">When: ${season.label}</span>` : "",
    style ? `<span class="tag">Style: ${style}</span>` : ""
  ].filter(Boolean).join("");
  const intro = filters ? `Trips matching your selections: ${[destination?.title, season?.label, style].filter(Boolean).join(" · ")}.` : "Explore all of our thoughtfully planned journeys across the Himalayas.";
  const results = matches.length
    ? `<div class="row g-4">${matches.map(trip => `<div class="col-md-6 col-lg-4">${tripCard(trip)}</div>`).join("")}</div>`
    : `${noResultsMarkup("Try another season or travel style to see more options.")}<div class="text-center mt-3"><a class="btn btn-primary-navy" href="${editSearchLink}">Update your search <i class="bi bi-arrow-right ms-2"></i></a></div>`;
  return `${pageHero(title, intro, destination?.image || photo("photo-1494783367193-149034c05e8f"), [{ label: "Tour packages", href: "tour-packages.html" }])}<section class="page-content"><div class="container"><div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4"><div><span class="eyebrow">Your search results</span><h2 class="h3 mt-2 mb-0">${matches.length} ${matches.length === 1 ? "journey" : "journeys"} found</h2></div><a class="btn btn-outline-navy" href="${editSearchLink}">Edit search</a></div>${filters ? `<div class="d-flex flex-wrap gap-2 mb-4" aria-label="Selected search filters">${filters}</div>` : ""}${results}</div></section>`;
}
function destinationDetail(slug) {
  const dest = destinations.find(d => d.slug === slug) || destinations[0];
  const list = trips.filter(trip => trip.destinations.includes(slug));
  const listings = list.length
    ? `<div class="row g-4">${list.map(trip => `<div class="col-md-6 col-lg-4">${tripCard(trip)}</div>`).join("")}</div>`
    : noResultsMarkup(`We don't have a published journey for ${dest.title} just yet. Check back soon.`);
  return `${pageHero(dest.title, `Explore the landscapes, routes, and local character of ${dest.title}, ${dest.sub}. Compare the journeys below and ask about current conditions and plans before you book.`, dest.image, [{ label: "Destinations", href: "#/destinations" }])}<section class="section"><div class="container"><div class="feature-split"><div><span class="eyebrow">A place to find your pace</span><h2>Explore with curiosity.<br>Travel with care.</h2><p>Start by deciding what you want from the journey: a walking route, time in town, a cultural visit, or a mix of all three. The right balance depends on the season and the people travelling with you.</p><p>Use the trips below as a starting point. Confirm route access, accommodation, transport, inclusions, and current pricing with the trip team before making plans.</p><div class="feature-list"><div><i class="bi bi-signpost-split"></i> Compare route styles</div><div><i class="bi bi-cloud-sun"></i> Check conditions before travel</div><div><i class="bi bi-person-walking"></i> Choose a comfortable pace</div><div><i class="bi bi-chat-dots"></i> Ask for current trip details</div></div><a class="btn btn-primary-navy" href="#/planner">Plan a ${dest.title} journey</a></div><div class="feature-image">${image(dest.image, `${dest.title} landscape`)}${image(dest.aboutImage, `A different view of ${dest.title}`, "image-inset")}</div></div></div></section><section class="section section-soft"><div class="container">${sectionHeading("Explore this region", `Journeys in ${dest.title}`, "Review the trip styles below, then ask for the latest dates and inclusions.")}${listings}</div></section>`;
}
function destinationHotelsPage(destination) {
  const title = destination.slug === "sandakphu" ? "Stays on the Sandakphu route" : `Hotels in ${destination.title}`;
  const intro = "Browse selected places to stay, check their locations and call the property before booking.";
  return `${pageHero(escapeHtml(title), intro, escapeHtml(destination.image), [
    { label: "Destinations", href: routeHref("destinations") },
    { label: escapeHtml(destination.title), href: routeHref(`destination/${destination.slug}`) }
  ])}
    <section class="page-content hotel-directory" aria-labelledby="destination-hotels-title">
      <div class="container">
        <h2 class="h3 mb-4" id="destination-hotels-title">Places to stay</h2>
        ${destination.slug === "sandakphu" ? '<p class="mb-4">The route follows the India–Nepal border. Confirm access and overnight stay rules with your guide before booking a lodge in Nepal.</p>' : ""}
        <p data-hotel-status role="status">Loading hotel listings…</p>
        <div class="hotel-grid" data-hotel-list></div>
        <a class="btn btn-outline-navy mt-4" href="${routeHref(`destination/${destination.slug}`)}"><i class="bi bi-arrow-left me-2" aria-hidden="true"></i>Back to ${escapeHtml(destination.title)}</a>
      </div>
    </section>`;
}

const destinationHotelRequests = new Map();
const hotelSectionId = hotel => `hotel-${siteSearchSlug(`${hotel.name} ${hotel.address}`)}`;
function getDestinationHotels(slug) {
  if (!destinationHotelRequests.has(slug)) {
    const url = `${siteContentApiBase}/api/destination-hotels?${new URLSearchParams({ destination: slug })}`;
    destinationHotelRequests.set(slug, fetch(url, { signal: AbortSignal.timeout(10000) }).then(async response => {
      if (!response.ok) throw new Error("Hotel lookup failed");
      const { hotels } = await response.json();
      if (!Array.isArray(hotels)) throw new Error("Invalid hotel listings");
      return hotels;
    }).catch(error => {
      destinationHotelRequests.delete(slug);
      throw error;
    }));
  }
  return destinationHotelRequests.get(slug);
}

async function loadDestinationHotels(slug, root) {
  const status = root.querySelector("[data-hotel-status]");
  const list = root.querySelector("[data-hotel-list]");
  if (!status || !list) return;
  status.textContent = "Loading hotel listings…";
  try {
    const hotels = await getDestinationHotels(slug);
    if (!list.isConnected) return;
    list.innerHTML = hotels.map(hotel => {
      const phone = hotel.phone.replaceAll(" ", "");
      const canCall = /^\+\d{7,15}$/.test(phone);
      const source = parseUrl(hotel.sourceUrl);
      const photo = parseUrl(hotel.imageUrl);
      const photoSource = parseUrl(hotel.imageSourceUrl);
      const mapUrl = `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${hotel.name}, ${hotel.address}` })}`;
      const name = escapeHtml(hotel.name);
      const phoneDetails = `<i class="bi bi-telephone" aria-hidden="true"></i><span><small>${escapeHtml(hotel.phoneLabel === "Phone" ? "Call property" : hotel.phoneLabel)}</small><strong>${escapeHtml(hotel.phone)}</strong></span>`;
      return `<article class="hotel-card" id="${escapeHtml(hotelSectionId(hotel))}">
        <div class="hotel-card-media">
          <i class="bi bi-building" aria-hidden="true"></i>
          ${photo?.protocol === "https:" ? `<img class="hotel-card-photo" src="${escapeHtml(photo.href)}" alt="Photo of ${name}" width="640" height="400" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}
        </div>
        <div class="hotel-card-details">
          <h3>${name}</h3>
          <p class="hotel-card-address"><i class="bi bi-geo-alt" aria-hidden="true"></i><span>${escapeHtml(hotel.address)}</span></p>
        </div>
        <div class="hotel-card-actions">
          ${canCall ? `<a class="hotel-card-call" href="tel:${phone}" aria-label="Call ${name} at ${escapeHtml(hotel.phone)}">${phoneDetails}<span class="hotel-card-call-compact">Call hotel</span></a>` : `<div class="hotel-card-call">${phoneDetails}</div>`}
          <a class="hotel-card-map" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener" aria-label="Directions to ${name}"><i class="bi bi-signpost-2" aria-hidden="true"></i>Directions</a>
        </div>
        <div class="hotel-card-sources">
          ${source?.protocol === "https:" ? `<a href="${escapeHtml(source.href)}" target="_blank" rel="noopener">Contact source</a>` : ""}
          ${photo?.protocol === "https:" && photoSource?.protocol === "https:" ? `<a data-hotel-photo-source href="${escapeHtml(photoSource.href)}" target="_blank" rel="noopener">Photo source</a>` : ""}
        </div>
      </article>`;
    }).join("");
    list.querySelectorAll(".hotel-card-photo").forEach(photo => {
      const removeBrokenPhoto = () => {
        photo.closest("article")?.querySelector("[data-hotel-photo-source]")?.remove();
        photo.remove();
      };
      photo.addEventListener("error", removeBrokenPhoto, { once: true });
      if (photo.complete && !photo.naturalWidth) removeBrokenPhoto();
    });
    status.textContent = hotels.length ? "" : "There are no published hotel listings for this destination yet.";
    if (hotels.length) status.classList.add("visually-hidden");
    revealSiteSection(list);
  } catch {
    if (!status.isConnected) return;
    status.innerHTML = 'Hotel listings are temporarily unavailable. <button class="btn btn-outline-navy btn-sm ms-2" type="button">Try again</button>';
    status.querySelector("button").addEventListener("click", () => loadDestinationHotels(slug, root), { once: true });
  }
}

function tripDetail(slug) {
  const trip = trips.find(t => t.slug === slug) || trips[0];
  return `${pageHero(trip.title, trip.description, trip.image, [{ label: "Tour packages", href: "#/packages" }])}<section class="section"><div class="container"><div class="row g-5"><div class="col-lg-8"><span class="tag">${trip.category}</span><h2 class="mt-3">The long way is the lovely way.</h2><p>Come experience the hills at a human pace. This thoughtfully planned journey makes room for local stories, easy moments and time to take it all in. Our trip leaders are on hand to make the days feel seamless, while keeping the experience genuinely local.</p><h3 class="mt-4">The journey, at a glance</h3><div class="row g-3 my-2"><div class="col-6 col-md-3"><div class="content-panel"><small>Duration</small><br><strong>${trip.days}</strong></div></div><div class="col-6 col-md-3"><div class="content-panel"><small>Pace</small><br><strong>${trip.level}</strong></div></div><div class="col-6 col-md-3"><div class="content-panel"><small>Group size</small><br><strong>6–10 people</strong></div></div><div class="col-6 col-md-3"><div class="content-panel"><small>Region</small><br><strong>${trip.region}</strong></div></div></div><h3 class="mt-4">A few things to know</h3><ul><li>Local trip leader and thoughtfully planned daily route</li><li>Handpicked stays and select meals, as detailed in your confirmation</li><li>Small group setting with time to explore independently</li><li>Trip-specific packing and arrival notes shared before departure</li></ul><div class="accordion mt-4" id="tripFaq"><div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button" data-bs-toggle="collapse" data-bs-target="#tripFaqOne">What should I bring?</button></h3><div id="tripFaqOne" class="accordion-collapse collapse show" data-bs-parent="#tripFaq"><div class="accordion-body small>We send a practical packing list based on the season and route before your trip. Good walking shoes and layers are a great place to start.</div></div></div><div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" data-bs-toggle="collapse" data-bs-target="#tripFaqTwo">Can I join solo?</button></h3><div id="tripFaqTwo" class="accordion-collapse collapse" data-bs-parent="#tripFaq"><div class="accordion-body small">Absolutely. Many travellers join on their own and meet their group along the way.</div></div></div></div></div><div class="col-lg-4"><div class="sidebar-card trip-summary-sidebar"><span class="tag">Small groups</span><h3 class="mt-3">${trip.title}</h3><p class="small">Starting from</p><div class="h3">${trip.price} <small class="fs-6">/ person</small></div><hr><p><i class="bi bi-calendar3 me-2"></i>Next departure: Nov 18, 2026</p><p><i class="bi bi-check-circle me-2"></i>Flexible date options</p><a class="btn btn-primary-navy w-100 mt-2" href="#/booking">Check availability <i class="bi bi-arrow-right ms-2"></i></a><a class="btn btn-outline-navy w-100 mt-2" href="${journeyEnquiryHref("trip", trip.slug)}">Ask us a question</a><small class="d-block mt-3">Trip details and terms confirmed before booking.</small></div></div></div></div></section>`;
}
function finalizeTripDetail(root, trip) {
  root.querySelector(".col-lg-8 > .row.g-3.my-2")?.classList.add("trip-planning-cards");
  const heading = [...root.querySelectorAll(".col-lg-8 > h3")].find(item => item.textContent.trim() === "The journey, at a glance");
  const summary = heading?.nextElementSibling;
  if (heading && summary) {
    heading.textContent = "Planning details to confirm";
    summary.innerHTML = `<div class="col-6 col-md-3"><div class="content-panel"><small>Trip style</small><br><strong>${trip.category}</strong></div></div><div class="col-6 col-md-3"><div class="content-panel"><small>Walking pace</small><br><strong>${trip.level}</strong></div></div><div class="col-6 col-md-3"><div class="content-panel"><small>Region</small><br><strong>${trip.region}</strong></div></div><div class="col-6 col-md-3"><div class="content-panel"><small>Dates and price</small><br><strong>Confirm by enquiry</strong></div></div>`;
  }
  const details = root.querySelector(".col-lg-8 > ul");
  if (details) details.innerHTML = "<li>Confirm the route, walking effort, and current access conditions.</li><li>Ask which transport, accommodation, meals, and permits are included.</li><li>Share mobility, dietary, or equipment needs before making arrangements.</li><li>Request current dates, inclusions, and pricing in writing.</li>";
  const intro = root.querySelector(".col-lg-8 > h2 + p");
  if (intro) intro.textContent = "Use this outline as a starting point for your enquiry. The exact route, travel dates, transport, accommodation, and inclusions should be confirmed for your plans.";
  const faq = root.querySelector("#tripFaq");
  if (faq) faq.outerHTML = `<section class="content-panel mt-4"><h3 class="h5">Before you confirm</h3><p class="mb-0">Request the current itinerary, route effort, accessibility details, accommodation, transport, inclusions, and total price in writing. Conditions and availability can change.</p></section>`;
  const aside = root.querySelector(".col-lg-4");
  if (aside) aside.innerHTML = `<div class="content-panel"><span class="tag">${trip.category}</span><h2 class="h4 mt-3">Details to request</h2><ul class="mb-4"><li>Current dates and route access</li><li>Written inclusions and total price</li><li>Transport, accommodation, and meal details</li><li>Walking effort and accessibility information</li></ul><a class="btn btn-primary-navy w-100" href="${routeHref("booking")}?trip=${encodeURIComponent(trip.slug)}">Request this journey</a><a class="btn btn-outline-navy w-100 mt-2" href="${journeyEnquiryHref("trip", trip.slug)}">Ask a question</a></div>`;
}
function blogPage() {
  const featured = articles[0];
  return `${pageHero("The TREKKING journal", "Trail notes, thoughtful travel ideas and the little details that make a place feel like yours.", photo("photo-1551632811-561732d1e306"))}<section class="page-content"><div class="container"><div class="featured-article">${image(featured.image, featured.title)}<div class="featured-article-copy"><span class="tag">Featured story</span><h2 class="mt-3">${featured.title}</h2><p>${featured.excerpt}</p><div class="blog-meta mb-3">${[featured.author, featured.date, featured.read].filter(Boolean).join(" · ")}</div><a class="text-link" href="#/blog/article">Read the story <i class="bi bi-arrow-right"></i></a></div></div><div class="row g-5"><div class="col-lg-8"><div class="filter-bar"><input class="search-input" id="articleSearch" type="search" placeholder="Search stories..." aria-label="Search stories"><div class="d-flex flex-wrap gap-2" id="articleFilters"><button class="filter-chip active" data-article-filter="all" aria-pressed="true">All stories</button>${[...new Set(articles.map(a => a.category))].map(c => `<button class="filter-chip" data-article-filter="${c}" aria-pressed="false">${c}</button>`).join("")}</div></div><div class="row g-4" id="articleGrid">${articles.slice(1).map(a => `<div class="col-md-6 article-result" data-category="${a.category}" data-search="${`${a.title} ${a.excerpt} ${a.category}`.toLowerCase()}">${articleCard(a)}</div>`).join("")}</div><nav class="mt-5" aria-label="Blog pages"><ul class="pagination"><li class="page-item active"><a class="page-link" href="#/blog" aria-current="page">1</a></li><li class="page-item"><a class="page-link" href="#/blog">2</a></li><li class="page-item"><a class="page-link" href="#/blog">Next <i class="bi bi-arrow-right"></i></a></li></ul></nav></div><aside class="col-lg-4"><div class="sidebar-card"><h3>Popular notes</h3>${articles.slice(1, 4).map(a => `<a href="${articleNoteHref(a)}">${a.title}<i class="bi bi-arrow-up-right"></i></a>`).join("")}</div><div class="sidebar-card"><h3>Categories</h3>${[...new Set(articles.map(a => a.category))].map(c => `<a href="#/blog" data-category-jump="${c}">${c}<i class="bi bi-arrow-right"></i></a>`).join("")}</div><div class="sidebar-card"><h3>A little note from us</h3><p class="small">Occasional stories and good ideas for wherever you're headed.</p><form class="newsletter-form flex-column" data-message="Thanks for joining us. Watch your inbox!"><input type="email" placeholder="Email address" aria-label="Email address" required><button class="btn btn-primary-navy" type="submit">Subscribe</button></form></div></aside></div></div></section>`;
}
function articlePage() {
  const article = articles[0];
  const toc = ["Before you go", "Build your base", "Pack with purpose", "On the trail"];
  return `${pageHero(article.title, "A practical, no-pressure guide to getting ready for your first multi-day walk in the mountains.", "", [{ label: "Journal", href: "#/blog" }])}<section class="page-content"><div class="container"><div class="row align-items-center mb-4"><div class="col-md"><div class="author-card"><img src="${photo("photo-1534528741775-53994a69daeb", 120)}" alt="Aditi Sen"><div><strong>Aditi Sen</strong><small class="d-block">${[article.date, article.read].filter(Boolean).join(" · ")}</small></div></div></div><div class="col-md-auto mt-3 mt-md-0"><div class="share-buttons" aria-label="Share article"><a href="https://www.facebook.com/sharer/sharer.php?u=https://trekking.example/#/blog/article" aria-label="Share on Facebook"><i class="bi bi-facebook"></i></a><a href="https://twitter.com/intent/tweet?url=https://trekking.example/#/blog/article" aria-label="Share on X"><i class="bi bi-twitter-x"></i></a><a href="mailto:?subject=How%20to%20prepare%20for%20your%20first%20Himalayan%20trek" aria-label="Share by email"><i class="bi bi-envelope"></i></a></div></div></div><div class="article-layout"><article class="article-body">${image(article.image, article.title)}<p class="lead mt-3">Your first trek doesn't have to be a test of toughness. With a little preparation, the right layers and a willingness to go at your own pace, the trail has a way of meeting you where you are.</p><div class="author-card my-4"><img src="${photo("photo-1534528741775-53994a69daeb", 120)}" alt="Aditi Sen"><p class="mb-0"><strong>A note from Aditi</strong><br><span class="small">Trip leader, occasional tea enthusiast and firm believer in taking the long way around.</span></p></div><h2 id="before-you-go">${toc[0]}</h2><p>Start by choosing a route that feels exciting and manageable. Look at the number of walking hours, the altitude and the type of terrain rather than focusing only on distance. A good trip operator will answer questions honestly and help you decide if a route suits you.</p><p>Build a little more walking into your everyday routine. Consistency matters more than speed: a few comfortable walks each week, including a longer one at the weekend, can help you feel more at ease.</p><figure>${image(photo("photo-1551632811-561732d1e306", 1100), "Hikers following a mountain trail")}<figcaption>Give yourself time to find your own rhythm on the trail.</figcaption></figure><h2 id="build-your-base">${toc[1]}</h2><p>You don't need a complicated training plan. Regular walks, stairs and gentle strength work can all help. Practise with the shoes and daypack you plan to bring, and leave space to rest between bigger efforts.</p><div class="content-panel"><strong><i class="bi bi-lightbulb me-2"></i>A kinder goal</strong><p class="mb-0 mt-2">Aim to finish each practice walk feeling like you could do a little more tomorrow. The mountains will still be there; your body deserves a thoughtful introduction.</p></div><h2 id="pack-with-purpose">${toc[2]}</h2><p>Weather can shift quickly in the hills. Pack light, breathable layers that work together, a waterproof outer layer, sun protection, water and any personal medication. Your trip leader should share a route-specific packing list before departure.</p><ul><li>Comfortable, already-worn-in walking shoes</li><li>Warm and waterproof layers for changing conditions</li><li>A small daypack and refillable water bottle</li><li>Sun protection and personal essentials</li></ul><h2 id="on-the-trail">${toc[3]}</h2><p>Walk at a pace that lets you talk, take breaks and notice the world around you. Tell your leader if you feel unwell, drink water regularly and follow local guidance. The best first trek is the one you enjoy enough to want to do again.</p><hr><h3>Keep exploring</h3><p>Curious about a first trek? <a href="#/trip/sandakphu">Take a look at our Sandakphu journey</a> or <a href="#/contact">ask us a question</a>.</p></article><aside class="article-sidebar"><nav class="toc"><h3>In this story</h3>${toc.map((x, i) => `<a href="#${["before-you-go","build-your-base","pack-with-purpose","on-the-trail"][i]}">${x}</a>`).join("")}</nav><div class="sidebar-card mt-3"><h3>Recent notes</h3>${articles.slice(1, 4).map(a => `<a href="${articleNoteHref(a)}">${a.title}<i class="bi bi-arrow-up-right"></i></a>`).join("")}</div><div class="sidebar-card"><h3>Get the good notes</h3><p class="small">A thoughtful travel note, every now and then.</p><form class="newsletter-form flex-column" data-message="You're subscribed. Happy trails!"><input type="email" placeholder="Email address" aria-label="Email address" required><button class="btn btn-primary-navy" type="submit">Subscribe</button></form></div></aside></div><section class="mt-5"><h2 class="mb-4">More from the journal</h2><div class="row g-4">${articles.slice(1, 4).map(a => `<div class="col-md-4">${articleCard(a)}</div>`).join("")}</div></section></div></section>`;
}
function legalPage(slug) {
  const data = legalData[slug];
  const sections = data.sections.map(([title, copy], i) => `<section id="legal-${i + 1}"><h2>${i + 1}. ${title}</h2><p>${copy}</p></section>`).join("");
  const cookiePreferences = slug === "cookies" ? `<form class="content-panel mt-4" id="cookiePreferences"><h2 class="mt-0">Manage optional cookies</h2><p>Essential storage is always on. Choose whether to allow optional categories on this device.</p><div class="form-check mb-2"><input class="form-check-input" type="checkbox" checked disabled id="cookieEssential"><label class="form-check-label" for="cookieEssential">Essential — required for basic site operation</label></div><div class="form-check mb-2"><input class="form-check-input" type="checkbox" id="cookieAnalytics"><label class="form-check-label" for="cookieAnalytics">Analytics — help us understand site usage</label></div><div class="form-check mb-3"><input class="form-check-input" type="checkbox" id="cookieMarketing"><label class="form-check-label" for="cookieMarketing">Marketing — measure promotions and campaigns</label></div><button class="btn btn-primary-navy" type="submit">Save preferences</button></form>` : "";
  return `${pageHero(data.title, data.intro, "", [{ label: "Information", href: "#/faq" }])}<section class="page-content"><div class="container"><div class="legal-layout"><nav class="legal-toc" aria-label="On this page"><strong>On this page</strong>${data.sections.map(([title], i) => `<a href="#legal-${i + 1}">${i + 1}. ${title}</a>`).join("")}<a href="#legal-contact">Contact</a></nav><article class="legal-content"><p class="legal-updated"><strong>Last updated:</strong> November 5, 2026</p><p>${data.intro}</p>${sections}${cookiePreferences}<section id="legal-contact"><h2>Questions? Get in touch.</h2><p>Contact us at ${bookingEmailLink} or call +91 12345 67890. Replace these editable contact placeholders with your approved business details before publishing.</p><div class="alert alert-warning small mt-4">This is starter website copy for review, not legal advice. Have the final policy reviewed for your business and applicable jurisdictions before publication. No company registration details or unverified promises are stated here.</div></section><a class="text-link mt-3 d-inline-flex" href="#" data-back-top>Back to top <i class="bi bi-arrow-up"></i></a></article></div></div></section>`;
}
function faqPage() {
  const groups = [
    ["Booking", ["How do I book a trip?", "Can I join a trip by myself?", "When is my booking confirmed?"]],
    ["Payments", ["How can I pay?", "When is payment due?"]],
    ["Cancellations", ["What if I need to cancel?", "Can I change my travel dates?"]],
    ["Trekking", ["Do I need prior trekking experience?", "How fit do I need to be?"]],
    ["Stays & safety", ["What kind of accommodation is included?", "What happens if the weather changes?"]]
  ];
  return `${pageHero("A few useful answers", "A little clarity before the adventure. Still have a question? Our team is happy to help.", photo("photo-1472396961693-142e6e269027"))}<section class="page-content"><div class="container"><div class="row g-5"><div class="col-lg-8">${groups.map((group, gi) => `<h2 class="h4 mt-4 mb-3">${group[0]} FAQs</h2><div class="accordion mb-4" id="faq-${gi}">${group[1].map((q, qi) => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button ${qi ? "collapsed" : ""}" data-bs-toggle="collapse" data-bs-target="#faq-${gi}-${qi}">${q}</button></h3><div id="faq-${gi}-${qi}" class="accordion-collapse collapse ${qi ? "" : "show"}" data-bs-parent="#faq-${gi}"><div class="accordion-body small text-muted">${faqAnswer(q)}</div></div></div>`).join("")}</div>`).join("")}</div><aside class="col-lg-4"><div class="sidebar-card"><h3>Need a human answer?</h3><p>Tell us what's on your mind and we'll point you in the right direction.</p><a class="btn btn-primary-navy w-100" href="#/contact">Talk to our team</a></div></aside></div></div></section>`;
}
function faqAnswer(question) {
  if (question.includes("book")) return "Use a trip page to compare route ideas, then request the current itinerary, inclusions, and total price in writing. This site does not submit bookings.";
  if (question.includes("myself")) return "Solo participation depends on the specific departure and its arrangements. Ask the trip provider about availability, rooming, and any single-occupancy cost before booking.";
  if (question.includes("confirmed")) return "A booking is not confirmed through this website. Treat it as confirmed only after you receive written confirmation directly from the service provider.";
  if (question.includes("pay") || question.includes("due")) return "This website does not process payments. Request a written quote and verify the provider and payment instructions independently before sending money.";
  if (question.includes("cancel") || question.includes("dates")) return "Cancellation terms and date changes depend on the provider and trip. Read the written terms before paying and keep a copy of the confirmation.";
  if (question.includes("experience") || question.includes("fit")) return "Compare the walking grade with your recent experience, ask about terrain and daily effort, and share any health or mobility needs before committing.";
  if (question.includes("accommodation")) return "Accommodation differs by route. Ask which stays, room arrangements, meals, and accessibility features are included in the written itinerary.";
  return "Weather, access, and local guidance can change. Confirm the latest route conditions with the provider shortly before travel and follow local safety advice.";
}
function requestedJourneyEnquiry() {
  const selections = [...new URLSearchParams(location.search)].filter(([kind]) => kind === "trip" || kind === "destination");
  if (selections.length !== 1) return null;
  const [[kind, slug]] = selections;
  const item = (kind === "trip" ? trips : destinations).find(entry => entry.slug === slug);
  if (!item) return null;
  return { kind, item, href: kind === "trip" ? tripDetailHref(slug) : routeHref(`destination/${slug}`) };
}

function journeyEnquiryPage(enquiry) {
  if (!enquiry) {
    return `${pageHero("Choose a journey or destination", "Open a journey or destination to find its enquiry form.")}
      <section class="page-content"><div class="container d-flex flex-wrap gap-2">
        <a class="btn btn-primary-navy" href="${routeHref("destinations")}">Explore destinations</a>
        <a class="btn btn-outline-navy" href="${routeHref("packages")}">Browse journeys</a>
      </div></section>`;
  }

  const { kind, item, href } = enquiry;
  const isTrip = kind === "trip";
  const title = escapeHtml(item.title);
  const nearbyTrips = isTrip ? [] : trips.filter(trip => trip.destinations?.includes(item.slug));
  const details = isTrip
    ? [["Region", item.region], ["Travel style", item.category], ["Walking pace", item.level]]
    : [["Location", item.sub], ["Published journeys", nearbyTrips.length]];
  const travelMonth = new Date().toISOString().slice(0, 7);
  return `${pageHero(`Enquire about ${title}`, "Ask the trip team about dates, availability, and pricing for the plans you have in mind.", escapeHtml(item.image), [
    { label: isTrip ? "Tour packages" : "Destinations", href: routeHref(isTrip ? "packages" : "destinations") },
    { label: title, href }
  ])}
  <section class="page-content">
    <div class="container">
      <div class="row g-4 align-items-start">
        <aside class="col-lg-4">
          <div class="content-panel">
            <h2 class="h4">${isTrip ? "Journey details" : "Destination details"}</h2>
            ${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}
            <dl class="journey-enquiry-details">${details.filter(([, value]) => value || value === 0).map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
            <a class="text-link" href="${href}">View ${isTrip ? "journey" : "destination"} <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
          </div>
        </aside>
        <div class="col-lg-8">
          <form class="content-panel" id="journeyEnquiryForm" data-kind="${kind}" data-slug="${escapeHtml(item.slug)}" aria-labelledby="journeyEnquiryHeading">
            <h2 class="h4" id="journeyEnquiryHeading">Your enquiry</h2>
            <p class="small">All fields are required.</p>
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label" for="journeyEnquiryName">Full name</label>
                <input class="form-control" id="journeyEnquiryName" name="name" autocomplete="name" required minlength="2" maxlength="120">
              </div>
              <div class="col-md-6">
                <label class="form-label" for="journeyEnquiryEmail">Email address</label>
                <input class="form-control" id="journeyEnquiryEmail" name="email" type="email" autocomplete="email" required maxlength="254">
              </div>
              <div class="col-md-6">
                <label class="form-label" for="journeyEnquiryPhone">Phone number</label>
                <input class="form-control" id="journeyEnquiryPhone" name="phone" type="tel" autocomplete="tel" required maxlength="40">
              </div>
              <div class="col-sm-6 col-md-3">
                <label class="form-label" for="journeyEnquiryDate">Travel month</label>
                <input class="form-control" id="journeyEnquiryDate" name="date" type="month" required min="${travelMonth}" placeholder="YYYY-MM" pattern="[0-9]{4}-(0[1-9]|1[0-2])">
              </div>
              <div class="col-sm-6 col-md-3">
                <label class="form-label" for="journeyEnquiryGuests">Travellers</label>
                <input class="form-control" id="journeyEnquiryGuests" name="guests" type="number" inputmode="numeric" min="1" step="1" required>
              </div>
              <div class="col-12">
                <label class="form-label" for="journeyEnquiryMessage">What would you like to know?</label>
                <textarea class="form-control" id="journeyEnquiryMessage" name="message" rows="5" required minlength="5" maxlength="2000" placeholder="Tell us what you’d like to confirm about the trip."></textarea>
              </div>
              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" id="journeyEnquiryConsent" name="consent" type="checkbox" required>
                  <label class="form-check-label" for="journeyEnquiryConsent">I agree to the <a class="text-decoration-underline" href="${routeHref("legal/privacy")}">Privacy Policy</a> and consent to being contacted about this enquiry.</label>
                </div>
              </div>
              <div class="col-12">
                <button class="btn btn-primary-navy" type="submit">Send enquiry <i class="bi bi-arrow-right ms-2" aria-hidden="true"></i></button>
                <p class="small mt-3 mb-0" role="status" data-enquiry-status hidden></p>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  </section>`;
}

function contactPage() {
  return `${pageHero("Let's talk about the trip", "A question, an idea or just not sure where to start? Send a note for the TREKKING team to review.", photo("photo-1470770841072-f978cf4d019e"))}<section class="page-content"><div class="container"><div class="row g-5"><div class="col-lg-5"><span class="eyebrow">Say hello</span><h2 class="mt-3">We're good listeners.</h2><p class="mt-3">Share what you're dreaming about. We'll help you figure out the rest, one thoughtful step at a time.</p><div class="sidebar-card mt-4"><h3>Reach our team</h3><a class="btn btn-primary-navy mb-3" href="/support-chat"><i class="bi bi-chat-dots me-2" aria-hidden="true"></i>Start live chat</a><p><i class="bi bi-telephone me-2"></i><a href="tel:+911234567890">+91 12345 67890</a></p><p><i class="bi bi-envelope me-2"></i>${bookingEmailLink}</p><p><i class="bi bi-whatsapp me-2"></i>WhatsApp: +91 12345 67890</p><p><i class="bi bi-geo-alt me-2"></i>Office address — add your business address</p><small>Replace contact placeholders with your verified business details.</small></div></div><div class="col-lg-7"><form class="content-panel" data-message="Thanks for reaching out. We'll be in touch soon."><div class="row g-3"><div class="col-md-6"><label class="form-label" for="contactName">Your name</label><input id="contactName" class="form-control" required autocomplete="name" placeholder="Name"></div><div class="col-md-6"><label class="form-label" for="contactEmail">Email address</label><input id="contactEmail" class="form-control" type="email" required autocomplete="email" placeholder="you@example.com"></div><div class="col-md-6"><label class="form-label" for="contactPhone">Phone (optional)</label><input id="contactPhone" class="form-control" type="tel" autocomplete="tel" placeholder="+91"></div><div class="col-md-6"><label class="form-label" for="contactInterest">What are you interested in?</label><select id="contactInterest" class="form-select"><option>Help me choose</option><option>Trekking</option><option>Weekend trip</option><option>Custom journey</option><option>Existing booking</option></select></div><div class="col-12"><label class="form-label" for="contactMessage">Your message</label><textarea id="contactMessage" class="form-control" rows="5" required placeholder="Tell us what you have in mind..."></textarea></div><div class="col-12"><div class="form-check"><input class="form-check-input" type="checkbox" id="privacyAgree" required><label class="form-check-label small" for="privacyAgree">I agree to the <a href="#/legal/privacy">Privacy Policy</a> and consent to being contacted about this enquiry.</label></div></div><div class="col-12"><button class="btn btn-primary-navy" type="submit">Send your note <i class="bi bi-arrow-up-right ms-2"></i></button><p class="form-hint small mt-3 mb-0" role="status">Your message will be saved for the trip team.</p></div></div></form></div></div></div></section>`;
}
function setupPlannerWizard() {
  const form = main.querySelector("#plannerForm");
  if (!form) return;
  const formRow = form.querySelector(".row");
  const stepIndicator = main.querySelector(".step-indicator");
  const title = main.querySelector(".trip-planner > h2");
  const description = main.querySelector(".trip-planner > p");
  if (!formRow || !stepIndicator || !title || !description) return;
  form.noValidate = true;
  const fieldColumns = [...formRow.children];
  const steps = [
    { title: "First, the kind of journey.", description: "Choose a place and the kind of experience you have in mind.", fields: ["plannerPlace", "plannerStyle"] },
    { title: "Let’s shape the details.", description: "Tell us when you’d like to go, who’s coming, and anything else we should know.", fields: ["plannerDates", "plannerPeople", "plannerDream"] },
    { title: "Where can we reach you?", description: "Add your contact details so the trip team can follow up.", fields: ["plannerEmail", "plannerName"] }
  ];
  fieldColumns.forEach(column => {
    const field = column.querySelector("input, select, textarea, button[type='submit']");
    const fieldId = field?.id;
    if (column.querySelector("button[type='submit']")) column.dataset.plannerStep = "2";
    else column.dataset.plannerStep = String(Math.max(0, steps.findIndex(step => step.fields.includes(fieldId))));
  });
  const actions = document.createElement("div");
  actions.className = "planner-step-actions";
  actions.innerHTML = `<button class="btn btn-outline-navy" type="button" data-planner-back><i class="bi bi-arrow-left me-2"></i>Back</button><span class="planner-step-count" data-planner-step-count aria-live="polite"></span><button class="btn btn-primary-navy" type="button" data-planner-next>Continue <i class="bi bi-arrow-right ms-2"></i></button>`;
  form.append(actions);
  let currentStep = 0;
  const backButton = actions.querySelector("[data-planner-back]");
  const nextButton = actions.querySelector("[data-planner-next]");
  const stepCount = actions.querySelector("[data-planner-step-count]");
  function showStep(step, moveFocus = false) {
    currentStep = Math.max(0, Math.min(steps.length - 1, step));
    form.dataset.currentStep = String(currentStep);
    fieldColumns.forEach(column => { column.hidden = Number(column.dataset.plannerStep) !== currentStep; });
    title.textContent = steps[currentStep].title;
    description.textContent = steps[currentStep].description;
    stepIndicator.setAttribute("role", "progressbar");
    stepIndicator.setAttribute("aria-valuemin", "1");
    stepIndicator.setAttribute("aria-valuemax", String(steps.length));
    stepIndicator.setAttribute("aria-valuenow", String(currentStep + 1));
    stepIndicator.setAttribute("aria-label", `Step ${currentStep + 1} of ${steps.length}`);
    stepIndicator.querySelectorAll("span").forEach((bar, index) => {
      bar.classList.toggle("active", index <= currentStep);
      if (index === currentStep) bar.setAttribute("aria-current", "step");
      else bar.removeAttribute("aria-current");
    });
    backButton.hidden = currentStep === 0;
    nextButton.hidden = currentStep === steps.length - 1;
    stepCount.textContent = `Step ${currentStep + 1} of ${steps.length}`;
    if (moveFocus) form.querySelector(`[data-planner-step="${currentStep}"] input, [data-planner-step="${currentStep}"] select, [data-planner-step="${currentStep}"] textarea`)?.focus();
  }
  nextButton.addEventListener("click", () => {
    const currentFields = fieldColumns.filter(column => Number(column.dataset.plannerStep) === currentStep).flatMap(column => [...column.querySelectorAll("input, select, textarea")]);
    const invalidField = currentFields.find(field => !field.checkValidity());
    if (invalidField) {
      invalidField.reportValidity();
      return;
    }
    showStep(currentStep + 1, true);
  });
  backButton.addEventListener("click", () => showStep(currentStep - 1, true));
  form.addEventListener("reset", () => showStep(0));
  form.addEventListener("keydown", event => {
    if (event.key !== "Enter" || currentStep === steps.length - 1 || event.target.tagName !== "INPUT") return;
    event.preventDefault();
    nextButton.click();
  });
  showStep(0);
}

function plannerPage() {
  return `${pageHero("Your trip, your way", "A good journey starts with a conversation. Tell us what matters to you and we'll help shape the right kind of escape.", photo("photo-1464822759023-fed622ff2c3b"))}<section class="page-content"><div class="container"><div class="trip-planner content-panel"><div class="step-indicator"><span class="active"></span><span></span><span></span></div><h2 class="h3">Let's start with the big picture.</h2><p class="small mb-4">No need to have it all figured out. This is just a helpful starting point.</p><form id="plannerForm"><div class="row g-3"><div class="col-md-6"><label for="plannerPlace" class="form-label">Where would you love to go?</label><select class="form-select" id="plannerPlace" required><option value="">Choose a place</option>${destinations.map(d => `<option>${d.title}</option>`).join("")}<option>Open to ideas</option></select></div><div class="col-md-6"><label for="plannerStyle" class="form-label">What feels like your kind of trip?</label><select class="form-select" id="plannerStyle" required><option value="">Choose a travel style</option><option>Trekking & walking</option><option>Culture & nature</option><option>Weekend escape</option><option>A bit of everything</option></select></div><div class="col-md-6"><label for="plannerDates" class="form-label">When are you thinking?</label><input class="form-control" id="plannerDates" placeholder="A month or rough dates"></div><div class="col-md-6"><label for="plannerPeople" class="form-label">How many people?</label><select class="form-select" id="plannerPeople"><option>Just me</option><option>2 people</option><option>3–5 people</option><option>6+ people</option></select></div><div class="col-12"><label for="plannerDream" class="form-label">Anything else we should know?</label><textarea class="form-control" id="plannerDream" rows="3" placeholder="A pace you love, a special occasion, a place you've always wanted to see..."></textarea></div><div class="col-md-6"><label for="plannerEmail" class="form-label">Your email</label><input type="email" class="form-control" id="plannerEmail" autocomplete="email" required placeholder="you@example.com"></div><div class="col-md-6"><label for="plannerName" class="form-label">Your name</label><input class="form-control" id="plannerName" autocomplete="name" required placeholder="Name"></div><div class="col-12 mt-3"><div class="alert alert-light border small mb-3" role="status">Submitting saves a trip enquiry for the TREKKING team.</div><button class="btn btn-primary-navy" type="submit">Start the conversation <i class="bi bi-arrow-right ms-2"></i></button></div></div></form></div></div></section>`;
}
function bookingPage() {
  return `${pageHero("A few details, then the daydreaming", "Send us your booking request. We'll check availability and confirm the trip details with you before anything is final.", photo("photo-1470770841072-f978cf4d019e"))}<section class="page-content"><div class="container"><div class="row g-5"><div class="col-lg-7"><form class="content-panel" id="bookingForm"><h2 class="h3 mb-4">Booking details</h2><div class="row g-3"><div class="col-12"><label class="form-label" for="bookingTrip">Choose a journey</label><select class="form-select" id="bookingTrip" required>${trips.map(t => `<option value="${t.slug}">${t.title}</option>`).join("")}</select></div><div class="col-md-6"><label class="form-label" for="bookingName">Full name</label><input class="form-control" id="bookingName" required autocomplete="name"></div><div class="col-md-6"><label class="form-label" for="bookingEmail">Email address</label><input class="form-control" id="bookingEmail" required type="email" autocomplete="email"></div><div class="col-md-6"><label class="form-label" for="bookingDate">Preferred departure</label><select class="form-select" id="bookingDate"><option>Nov 18, 2026</option><option>Dec 09, 2026</option><option>Jan 20, 2027</option><option>Flexible dates</option></select></div><div class="col-md-6"><label class="form-label" for="bookingGuests">Travellers</label><select class="form-select" id="bookingGuests"><option>1 traveller</option><option>2 travellers</option><option>3 travellers</option><option>4+ travellers</option></select></div><div class="col-12"><label class="form-label" for="bookingNotes">Anything we should know?</label><textarea class="form-control" id="bookingNotes" rows="3"></textarea></div><div class="col-12"><button class="btn btn-primary-navy" type="submit">Request to book <i class="bi bi-arrow-right ms-2"></i></button><p class="small mt-3 mb-0">Your request will be saved for the trip team. It is not confirmed until availability and payment terms are agreed.</p></div></div></form></div><aside class="col-lg-5"><div class="sidebar-card"><h3>What happens next?</h3><p>1. We check availability for your preferred departure.</p><p>2. We send confirmed trip details, inclusions and terms.</p><p>3. Your booking is final only after you confirm and complete the agreed payment.</p><a href="#/legal/cancellation">Read cancellation information <i class="bi bi-arrow-right"></i></a></div></aside></div></div></section>`;
}
function departuresPage() {
  return `${pageHero("Good days to get outside", "Find an upcoming group departure, or talk with us about dates that work better for you.", photo("photo-1464822759023-fed622ff2c3b"))}<section class="page-content"><div class="container"><div class="content-panel">${[["Sandakphu: the trail above the clouds","Nov 18 – Nov 24, 2026","7 days","₹18,500"],["Sikkim, slowly","Dec 09 – Dec 14, 2026","6 days","₹24,900"],["A little further into the hills","Jan 15 – Jan 17, 2027","3 days","₹6,400"],["Himachal beyond the postcards","Jan 20 – Jan 24, 2027","5 days","₹21,000"]].map((d,i)=>`<div class="departure-row"><div><strong>${d[0]}</strong><small>${d[1]}</small></div><div><small>Length</small>${d[2]}</div><div><small>From</small><span class="price">${d[3]}</span></div><div><span class="status-pill">${i === 0 ? "4 spots left" : "Open"}</span></div><a class="btn btn-outline-navy btn-sm" href="#/booking">Details</a></div>`).join("")}</div></div></section>`;
}
function reviewsPage() {
  return `${pageHero("Customer reviews", "Example reviews from a public trekking company profile. These are demo content and are not reviews of this website or its India journeys.", photo("photo-1500530855697-b586d89ba3ee"))}${customerReviewsSection(false)}`;
}
function communityPhotosPage() {
  return `${pageHero("Trail moments, shared by travellers", "A members-only collection of candid moments from the journeys our community takes. Upload a photo for review; approved photos are visible to signed-in members.", photo("photo-1500530855697-b586d89ba3ee"))}<section class="page-content"><div class="container community-photo-page"><div class="content-panel community-photo-upload"><span class="eyebrow">Traveller community</span><h2 class="h3 mt-2">Add your travel moment</h2><p>Share a photo from a trip. Our team reviews every upload before it appears to other members. JPG, PNG, or WebP, up to 5 MB.</p><div class="community-photo-locked" data-community-locked hidden><p class="mb-3">Sign in to view member photos or share your own.</p><button class="btn btn-primary-navy" type="button" data-open-auth>Sign in or create an account</button></div><div data-community-content hidden><form class="community-photo-form" data-community-photo-form><div class="row g-3"><div class="col-12"><label class="form-label" for="communityPhotoFile">Choose a travel photo</label><label class="community-photo-dropzone" data-community-dropzone for="communityPhotoFile"><input class="community-photo-file-input" id="communityPhotoFile" type="file" accept="image/jpeg,image/png,image/webp" required><span class="community-photo-dropzone-icon" aria-hidden="true"><i class="bi bi-cloud-arrow-up"></i></span><span class="community-photo-dropzone-copy"><strong data-community-file-name>Drag and drop your photo here</strong><span data-community-file-hint>or <span class="community-photo-browse">browse files</span> from your device</span><small>JPG, PNG, or WebP · up to 5 MB</small></span></label><div class="community-photo-file-preview" data-community-file-preview hidden></div></div><div class="col-md-6"><label class="form-label" for="communityPhotoLocation">Where was it taken? <span class="fw-normal">(optional)</span></label><input class="form-control" id="communityPhotoLocation" maxlength="120" placeholder="A place or trail"></div><div class="col-md-6"><label class="form-label" for="communityPhotoCaption">Caption <span class="fw-normal">(optional)</span></label><input class="form-control" id="communityPhotoCaption" maxlength="180" placeholder="A short note about this moment"></div><div class="col-12"><button class="btn btn-primary-navy" type="submit">Share photo for review <i class="bi bi-arrow-up-right ms-2"></i></button><p class="community-photo-form-status" data-community-upload-status role="status" aria-live="polite"></p></div></div></form></div></div><section class="community-photo-section" data-community-own-section hidden><div class="section-heading-row"><div><span class="eyebrow">Your uploads</span><h2 class="h3">Your submissions</h2></div></div><div class="community-photo-grid" data-community-own-photos></div></section><section class="community-photo-section"><div class="section-heading-row"><div><span class="eyebrow">From the community</span><h2 class="h3">Approved travel moments</h2></div></div><p class="community-photo-feed-status" data-community-feed-status role="status" aria-live="polite"></p><div class="community-photo-grid" data-community-approved-photos></div></section></div></section>`;
}

function setupCommunityPhotos(root) {
  const locked = root.querySelector("[data-community-locked]");
  if (!featureOn("COMMUNITY_UPLOADS")) {
    root.querySelector(".community-photo-upload")?.before(locked);
    locked.querySelector("p").textContent = "Sign in to view member photos.";
  }
  const content = root.querySelector("[data-community-content]");
  const ownSection = root.querySelector("[data-community-own-section]");
  const ownGrid = root.querySelector("[data-community-own-photos]");
  const approvedGrid = root.querySelector("[data-community-approved-photos]");
  const feedStatus = root.querySelector("[data-community-feed-status]");
  const uploadForm = root.querySelector("[data-community-photo-form]");
  const uploadStatus = root.querySelector("[data-community-upload-status]");
  const photoInput = root.querySelector("#communityPhotoFile");
  const dropzone = root.querySelector("[data-community-dropzone]");
  const fileName = root.querySelector("[data-community-file-name]");
  const fileHint = root.querySelector("[data-community-file-hint]");
  const filePreview = root.querySelector("[data-community-file-preview]");
  const maxPhotoBytes = 5 * 1024 * 1024;
  let previewObjectUrl = "";
  const clearPhotoSelection = () => {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = "";
    photoInput.value = "";
    fileName.textContent = "Drag and drop your photo here";
    fileHint.innerHTML = 'or <span class="community-photo-browse">browse files</span> from your device';
    filePreview.replaceChildren();
    filePreview.hidden = true;
  };
  const selectPhoto = file => {
    if (!file) return;
    if (! ["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      clearPhotoSelection();
      uploadStatus.textContent = "Choose a JPG, PNG, or WebP image."; return;
    }
    if (file.size > maxPhotoBytes) {
      clearPhotoSelection();
      uploadStatus.textContent = "Choose an image no larger than 5 MB."; return;
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    fileName.textContent = file.name;
    fileHint.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB · ready to share`;
    uploadStatus.textContent = "";
    filePreview.replaceChildren();
    const preview = document.createElement("img"); preview.alt = "Selected travel photo preview"; previewObjectUrl = URL.createObjectURL(file); preview.src = previewObjectUrl; filePreview.append(preview); filePreview.hidden = false;
  };
  photoInput.addEventListener("change", () => selectPhoto(photoInput.files[0]));
  for (const eventName of ["dragenter", "dragover"]) dropzone.addEventListener(eventName, event => { event.preventDefault(); dropzone.classList.add("is-dragging"); });
  for (const eventName of ["dragleave", "drop"]) dropzone.addEventListener(eventName, event => { event.preventDefault(); dropzone.classList.remove("is-dragging"); });
  dropzone.addEventListener("drop", event => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    const transfer = new DataTransfer(); transfer.items.add(file); photoInput.files = transfer.files; selectPhoto(file);
  });
  const makePhotoCard = (photoItem, isOwnQueue = false) => {
    const card = document.createElement("article"); card.className = "community-photo-card";
    const image = document.createElement("img"); image.src = photoItem.imageUrl; image.alt = photoItem.caption || `Travel photo from ${photoItem.location || "a community member"}`; image.loading = "lazy";
    const body = document.createElement("div"); body.className = "community-photo-card-body";
    const title = document.createElement("h3"); title.textContent = photoItem.caption || photoItem.location || "A moment on the trail";
    body.append(title);
    if (photoItem.location && photoItem.caption) { const place = document.createElement("p"); place.className = "community-photo-location"; place.textContent = photoItem.location; body.append(place); }
    if (isOwnQueue) {
      const note = document.createElement("p"); note.className = `community-photo-status is-${photoItem.status}`;
      note.textContent = photoItem.status === "rejected" ? "Not approved · only you can see this photo" : "Waiting for team approval · only you can see this photo";
      body.append(note);
    } else {
      const credit = document.createElement("p"); credit.className = "community-photo-credit"; credit.textContent = `Shared by ${photoItem.uploaderName || "a traveller"}`; body.append(credit);
    }
    if (photoItem.owner) {
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "btn btn-outline-navy btn-sm community-photo-delete"; remove.textContent = "Delete my photo";
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        try {
          const response = await fetch(`/api/travel-photos/${encodeURIComponent(photoItem.id)}`, { method: "DELETE" });
          const result = await response.json(); if (!response.ok) throw new Error(result.error || "The photo could not be deleted.");
          await load();
        } catch (error) { feedStatus.textContent = error.message || "The photo could not be deleted."; remove.disabled = false; }
      });
      body.append(remove);
    }
    card.append(image, body); return card;
  };
  let feedRequest = 0;
  const load = async () => {
    const request = ++feedRequest;
    feedStatus.textContent = "Loading member photos…";
    try {
      const response = await fetch("/api/travel-photos", { cache: "no-store" });
      const result = await response.json();
      if (request !== feedRequest || !feedStatus.isConnected) return;
      if (response.status === 401) {
        locked.hidden = false; content.hidden = true; ownSection.hidden = true; feedStatus.textContent = ""; return;
      }
      if (!response.ok) throw new Error(result.error || "Member photos could not be loaded.");
      locked.hidden = true; content.hidden = false;
      const photos = Array.isArray(result.photos) ? result.photos : [];
      const own = photos.filter(item => item.owner && item.status !== "approved");
      const approved = photos.filter(item => item.status === "approved");
      ownSection.hidden = !own.length;
      ownGrid.replaceChildren(...own.map(item => makePhotoCard(item, true)));
      approvedGrid.replaceChildren(...approved.map(item => makePhotoCard(item)));
      feedStatus.textContent = approved.length ? `${approved.length} approved photo${approved.length === 1 ? "" : "s"}.` : "No approved community photos yet. Be the first to share a moment.";
    } catch (error) {
      if (request !== feedRequest || !feedStatus.isConnected) return;
      feedStatus.textContent = error.message || "Member photos could not be loaded.";
      // Keep the upload form available to signed-in members when the gallery
      // query fails (for example, while the D1 photo migration is pending).
      try {
        const sessionResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const session = await sessionResponse.json();
        if (request === feedRequest && sessionResponse.ok && session.user) {
          locked.hidden = true;
          content.hidden = false;
          ownSection.hidden = true;
        }
      } catch {}
    }
  };
  uploadForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!uploadForm.reportValidity()) return;
    const file = root.querySelector("#communityPhotoFile").files[0];
    if (!file || file.size > maxPhotoBytes) { uploadStatus.textContent = "Choose an image no larger than 5 MB."; return; }
    const submit = uploadForm.querySelector('button[type="submit"]'); submit.disabled = true; uploadStatus.textContent = "Uploading your photo…";
    try {
      const data = new FormData(); data.set("file", file); data.set("caption", root.querySelector("#communityPhotoCaption").value); data.set("location", root.querySelector("#communityPhotoLocation").value);
      const response = await fetch("/api/travel-photos", { method: "POST", body: data });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "The photo could not be uploaded.");
      uploadForm.reset(); clearPhotoSelection(); uploadStatus.textContent = result.message || "Photo submitted for review.";
      await load();
    } catch (error) { uploadStatus.textContent = error.message || "The photo could not be uploaded."; }
    finally { submit.disabled = false; }
  });
  communityPhotosAuthListener = event => {
    if (!feedStatus.isConnected) return;
    if (!event.detail?.user) {
      locked.hidden = false;
      content.hidden = true;
      ownSection.hidden = true;
      ownGrid.replaceChildren();
      approvedGrid.replaceChildren();
    }
    load();
  };
  window.addEventListener("trekking-auth-state", communityPhotosAuthListener);
  load();
}
function aboutPage() {
  return `${pageHero("Travel should feel like something.", "We're a small team of curious people who believe the best journeys start with listening — to a place, to its people, and to what you need from a little time away.", photo("photo-1470770841072-f978cf4d019e"))}<section class="section"><div class="container"><div class="feature-split"><div class="feature-image">${image(photo("photo-1500530855697-b586d89ba3ee", 1000), "A sunrise in the hills")}${image(photo("photo-1551632811-561732d1e306", 500), "Walking together", "image-inset")}</div><div class="feature-copy"><span class="eyebrow">A different kind of journey</span><h2>Less checklist.<br>More connection.</h2><p>TREKKING began with a simple idea: travel can bring you closer to the places you visit when the people who know them best help show the way.</p><p>Today, we work with local trip leaders and small community partners to create unhurried journeys through the Himalayas. We sweat the details so there's room for the moments that can't be planned.</p><div class="feature-list"><div><i class="bi bi-person-heart"></i> People before itineraries</div><div><i class="bi bi-signpost-split"></i> Curiosity over checklists</div><div><i class="bi bi-tree"></i> Respect for local places</div><div><i class="bi bi-chat-heart"></i> Thoughtful from hello to home</div></div><a class="btn btn-primary-navy" href="#/packages">Come find your journey</a></div></div></div></section><section class="section section-soft"><div class="container">${sectionHeading("What matters to us", "Good travel is a relationship", "A place is never a backdrop. We're guests in somebody else's home, and we want every journey to feel mindful of that.", true)}<div class="row g-4"><div class="col-md-4"><div class="content-panel h-100"><i class="bi bi-people fs-3 text-primary"></i><h3 class="h5 mt-3">Go local</h3><p class="small mb-0">Work with local guides and hosts who bring real knowledge and warmth to every journey.</p></div></div><div class="col-md-4"><div class="content-panel h-100"><i class="bi bi-hourglass-split fs-3 text-primary"></i><h3 class="h5 mt-3">Make room</h3><p class="small mb-0">Keep groups small and days unhurried, with the space to listen, wander and be present.</p></div></div><div class="col-md-4"><div class="content-panel h-100"><i class="bi bi-heart fs-3 text-primary"></i><h3 class="h5 mt-3">Travel thoughtfully</h3><p class="small mb-0">Ask better questions about impact and keep learning how to show up well in the places we visit.</p></div></div></div></div></section>`;
}
function customerReviewsSection(home = false) {
  const visibleReviews = home ? customerReviews.slice(0, 3) : customerReviews;
  const cards = visibleReviews.map(review => {
    const avatar = image(review.image, "Illustrated sample profile avatar", "review-avatar-image");
    return `<div class="col-md-6 col-lg-4"><article class="review-card">${ratingStars(review.rating, 5, "Sample rating") }<p class="review-summary">${review.summary}</p><div class="review-person">${avatar}<div><strong>${review.name}</strong><small>${review.journey}</small></div></div><a class="review-source" href="${review.source}" target="_blank" rel="noopener noreferrer">Read on Trustpilot <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a></article></div>`;
  }).join("");
  const demoNotice = `<p class="reviews-demo-note"><i class="bi bi-info-circle" aria-hidden="true"></i> Demo content: paraphrased reviews from <a href="https://www.trustpilot.com/review/trekking-alps.com" target="_blank" rel="noopener noreferrer">Trekking Alps on Trustpilot</a>. These sample avatars and scores are illustrative, not the reviewers’ photos or ratings. They are not customers or reviews of this website.</p>`;
  const heading = home
    ? `<div class="section-heading-row">${sectionHeading("Example content", "Customer reviews", "A preview of how traveller feedback can appear on the site.")}<a class="btn btn-outline-navy" href="customer-reviews.html">View more reviews <i class="bi bi-arrow-right ms-2" aria-hidden="true"></i></a></div>`
    : sectionHeading("Example content", "Public trekking reviews", "These reviews belong to Trekking Alps in Italy, not to this India-travel website.", true);
  return `<section class="${home ? "section section-soft" : "page-content"}"><div class="container">${heading}${demoNotice}<div class="row g-4">${cards}</div></div></section>`;
}
function homepageApproachSection() {
  return customerReviewsSection(true);
}
function aboutFieldNotesSection() {
  const notes = [
    { title: "Read the place", copy: "Check local guidance, cultural expectations, and seasonal access before setting out.", image: photo("photo-1501785888041-af3ef285b470", 900), alt: "A mountain lake beneath surrounding peaks" },
    { title: "Choose a fitting pace", copy: "Match the route to your experience, energy, and the time you want to spend along the way.", image: photo("photo-1500534314209-a25ddb2bd429", 900), alt: "A winding trail through open hills" },
    { title: "Leave room for discovery", copy: "A thoughtful itinerary balances preparation with time to notice the small details of a place.", image: photo("photo-1486870591958-9b9d0d1dda99", 900), alt: "A mountain valley viewed from a high trail" }
  ];
  return `<section class="section"><div class="container">${sectionHeading("A field guide to travelling well", "Before, during, and beyond the route", "A few practical principles for making a journey more considered, wherever you go.", true)}<div class="row g-4">${notes.map(note => `<div class="col-md-4"><article class="about-note-card"><img src="${escapeHtml(resolveSiteAsset(note.image))}" alt="${note.alt}" loading="lazy"><div class="about-note-copy"><h3>${note.title}</h3><p>${note.copy}</p></div></article></div>`).join("")}</div></div></section><section class="section section-soft"><div class="container"><div class="about-commitment content-panel"><span class="eyebrow">A clear next step</span><h2 class="h3">Ask questions before you commit.</h2><p class="mb-4">Use the trip planner to describe the route, pace, and dates you have in mind. Confirm current conditions, inclusions, and pricing directly before making arrangements.</p><a class="btn btn-primary-navy" href="trip-planner.html">Plan a journey <i class="bi bi-arrow-right ms-2"></i></a></div></div></section>`;
}
function aboutNotFound() {
  return `${pageHero("A quieter kind of adventure", "Thoughtfully planned journeys through mountain places, made better by the people who call them home.", photo("photo-1464822759023-fed622ff2c3b"))}<section class="page-content"><div class="container"><div class="row g-4">${trips.slice(0,3).map(t=>`<div class="col-md-4">${tripCard(t)}</div>`).join("")}</div></div></section>`;
}
function honestStatusPage(kind) {
  const isBooking = kind === "confirmation";
  const heading = isBooking ? "Booking request status" : "Checking payment status…";
  const copy = isBooking ? "Use the reference from your booking request to view its status." : "We’re checking the payment record with the booking service.";
  return `<section class="section section-soft"><div class="container text-center py-5"><div class="display-1 text-warning" id="paymentStatusIcon"><i class="bi bi-hourglass-split" aria-hidden="true"></i></div><div aria-live="polite"><h1 class="h2 mt-4" id="paymentStatusHeading">${heading}</h1><p class="mx-auto my-3" id="paymentStatusCopy">${copy}</p><p class="small" id="paymentStatusReference" hidden></p></div><div id="bookingPayment"></div><a class="btn btn-primary-navy mt-3" href="booking-details.html">Booking form</a> <a class="btn btn-outline-navy mt-3" href="contact.html">Contact the trip team</a></div></section>`;
}
function passwordResetPage() {
  return `<section class="section section-soft"><div class="container py-5"><div class="content-panel mx-auto password-reset-panel"><span class="eyebrow">Account security</span><h1 class="h2 mt-2">Choose a new password</h1><p>Use at least 12 characters. This reset link can only be used once.</p><form id="passwordResetForm"><label class="form-label" for="passwordResetNew">New password</label><input class="form-control" id="passwordResetNew" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><label class="form-label mt-3" for="passwordResetConfirm">Confirm new password</label><input class="form-control" id="passwordResetConfirm" type="password" autocomplete="new-password" minlength="12" maxlength="128" required><button class="btn btn-primary-navy w-100 mt-4" type="submit">Update password</button></form><p class="auth-form-status" id="passwordResetStatus" role="status" aria-live="polite"></p><a class="btn btn-outline-navy mt-2" href="index.html">Return to TREKKING</a></div></div></section>`;
}
function setupPasswordResetForm() {
  const form = document.querySelector("#passwordResetForm");
  if (!form) return;
  enhancePasswordFields(form);
  const status = document.querySelector("#passwordResetStatus");
  const token = new URLSearchParams(location.hash.slice(1)).get("token") || "";
  if (!token) {
    form.hidden = true;
    status.textContent = "This reset link is incomplete. Request a new password reset from the sign-in window.";
    return;
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const password = form.querySelector("#passwordResetNew").value;
    const confirm = form.querySelector("#passwordResetConfirm").value;
    if (password !== confirm) {
      status.textContent = "Those passwords don’t match. Please check them and try again.";
      form.querySelector("#passwordResetConfirm").focus();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = "Updating your password…";
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, recaptchaToken: activeRecaptchaToken })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your password could not be updated.");
      form.hidden = true;
      status.textContent = result.message;
      history.replaceState(null, "", location.pathname);
    } catch (error) {
      status.textContent = error.message || "Your password could not be updated.";
    } finally {
      button.disabled = false;
    }
  });
}
async function resolveBookingStatus(kind, signal) {
  const reference = new URLSearchParams(location.search).get("ref");
  const isBooking = kind === "confirmation";
  const heading = document.querySelector("#paymentStatusHeading");
  const copy = document.querySelector("#paymentStatusCopy");
  const icon = document.querySelector("#paymentStatusIcon");
  const referenceLine = document.querySelector("#paymentStatusReference");
  if (!heading || !copy || !icon || !referenceLine) return;
  const setStatus = (title, message, variant = "warning", symbol = "exclamation-circle") => {
    heading.textContent = title;
    copy.textContent = message;
    icon.className = `display-1 text-${variant}`;
    icon.querySelector("i").className = `bi bi-${symbol}`;
  };
  if (!reference) {
    setStatus(isBooking ? "Booking reference needed" : "Payment not verified",
      isBooking ? "Open a booking from your account to view its status, or use the booking form to send a new request."
        : "No booking reference was provided. Open the request from your account or contact the trip team.");
    return;
  }
  const payment = document.querySelector("#bookingPayment");
  let result;
  try {
    const response = await fetch(`/api/bookings/${encodeURIComponent(reference)}`, { cache: "no-store", signal });
    if (response.status === 401) {
      setStatus("Sign in to check your booking", "Sign in with the account you used to send the booking request.");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn btn-outline-navy";
      button.dataset.openAuth = "";
      button.textContent = "Sign in";
      payment.append(button);
      const retry = event => {
        if (!event.detail.user) return;
        window.removeEventListener("trekking-auth-state", retry);
        button.remove();
        resolveBookingStatus(kind, signal);
      };
      window.addEventListener("trekking-auth-state", retry, { signal });
      return;
    }
    if (response.status === 404 && isBooking) {
      setStatus("Booking request not found", "Check your booking reference or open the request from your account.");
      return;
    }
    if (!response.ok) throw new Error("Booking status could not be loaded.");
    result = await response.json();
  } catch {
    if (signal.aborted) return;
    setStatus(isBooking ? "Booking status unavailable" : "Payment not verified",
      "We couldn’t check this reference. Try again later or contact the trip team.");
    return;
  }
  referenceLine.hidden = false;
  referenceLine.textContent = `Booking reference: ${result.reference}`;
  if (!isBooking) {
    if (result.paymentStatus === "paid") {
      setStatus("Deposit received", `Your payment for ${result.trip} has been verified. The trip team will confirm the itinerary and availability in writing.`, "success", "check-circle");
    } else {
      setStatus(kind === "payment-failed" ? "Payment not completed" : "Payment not verified",
        "No successful payment is recorded for this booking request. Contact the trip team for help.");
    }
    const bookingLink = referenceLine.closest("section").querySelector("a.btn-primary-navy");
    if (bookingLink) {
      bookingLink.href = bookingStatusHref(result.reference);
      bookingLink.textContent = "View booking request";
    }
    return;
  }
  if (result.status === "rejected") {
    setStatus("Booking request declined", `The trip team couldn’t accept your request for ${result.trip}. Contact the team to discuss other options.`);
    return;
  }
  const accepted = result.status === "accepted";
  const deposit = result.paymentStatus === "paid" ? " Your booking deposit has been received." : "";
  setStatus(accepted ? "Booking request accepted" : "Booking request received",
    `${accepted ? "The trip team accepted your request for" : "We received your request for"} ${result.trip}.${deposit} The trip team will confirm the final details in writing.`,
    "success", "check-circle");
  if (!featureOn("DEPOSIT_PAYMENTS") || !payment || deposit || !result.canPay || !result.tripSlug) return;
  try {
    const configResponse = await fetch(`/api/payments/config?trip=${encodeURIComponent(result.tripSlug)}`, { signal });
    if (!configResponse.ok) return;
    const config = await configResponse.json();
    if (!payment.isConnected || !config.enabled) return;
    const button = document.createElement("button");
    button.className = "btn btn-outline-navy mt-2";
    button.type = "button";
    button.textContent = `Pay booking deposit · ₹${config.amountInr.toLocaleString("en-IN")}`;
    button.addEventListener("click", async () => {
      button.disabled = true;
      try { await startRazorpayCheckout(result.reference); }
      catch (error) { showToast(error.message || "Checkout could not be started. Your request is still saved.", "error"); }
      finally { button.disabled = false; }
    });
    payment.append(button);
  } catch {
    if (payment.isConnected) payment.textContent = "Payment options are temporarily unavailable.";
  }
}
const adminSections = {
  forms: { title: "Submitted forms", icon: "inbox", description: "Review booking requests, enquiries, and newsletter signups." },
  activity: { title: "Site activity", icon: "shield", description: "Review recent reports of blocked actions on public pages." },
  orders: { title: "Shop orders", icon: "bag-check", description: "Review gear purchases, payment status, and delivery details." },
  accounts: { title: "Accounts", icon: "people", description: "View members, check active sign-ins, and manage account access." },
  promotions: { title: "Offers & announcements", icon: "megaphone", description: "Publish an offer, coupon code, or announcement in the banner visitors see below the site header." },
  chat: { title: "Live chat", icon: "chat-dots", description: "Reply to members and share files in private conversations." },
  content: { title: "Page content", icon: "file-text", description: "Choose a website page and click outlined text to edit it." },
  images: { title: "Page images", icon: "images", description: "Replace image URLs and update alternative text and responsive sources." },
  links: { title: "Buttons and links", icon: "link-45deg", description: "Change button labels, link text, and where links take visitors." },
  photos: { title: "Traveller photos", icon: "camera", description: "Review photos submitted for the community gallery." }
};
const adminFeatureFlags = {
  forms: ["ADMIN_SUBMISSIONS"],
  activity: ["INSPECT_SHORTCUT_RESTRICTIONS"],
  orders: [],
  accounts: ["ADMIN_ACCOUNTS"],
  promotions: ["OFFER_BANNER"],
  chat: ["SUPPORT_CHAT"],
  content: ["ADMIN_PAGE_EDITOR", "STORED_PAGE_CONTENT"],
  images: ["ADMIN_PAGE_EDITOR", "STORED_PAGE_CONTENT"],
  links: ["ADMIN_PAGE_EDITOR", "STORED_PAGE_CONTENT"],
  photos: ["COMMUNITY_PHOTOS", "ADMIN_PHOTO_REVIEW"]
};
for (const section of Object.keys(adminSections)) {
  if (!featureOn(...adminFeatureFlags[section])) delete adminSections[section];
}

function adminSection() {
  const section = new URLSearchParams(location.search).get("section");
  return Object.hasOwn(adminSections, section) ? section : Object.keys(adminSections)[0];
}

function adminHref(section, page) {
  const params = new URLSearchParams();
  if (section !== "forms") params.set("section", section);
  if (page) params.set("page", page);
  return `${routeHref("admin")}${params.size ? `?${params}` : ""}`;
}

function adminPage(section) {
  const { title, description } = adminSections[section];
  const page = new URLSearchParams(location.search).get("page");
  const reviewsSubmissions = section === "forms" || section === "photos";
  const screen = section === "forms" ? adminFormsMarkup()
    : section === "activity" ? '<p class="admin-status" role="status" data-site-activity-status>Loading site activity…</p><div class="admin-submissions" data-site-activity-list></div>'
    : section === "orders" ? '<div data-gear-orders><p class="admin-status" role="status">Loading shop orders…</p></div>'
    : section === "chat" ? `${supportChatAlertMarkup()}<div data-support-chat></div>`
    : section === "promotions" ? '<div data-admin-promotion><p class="admin-status" role="status">Loading banner…</p></div>'
    : section === "accounts" ? `<form class="admin-account-search d-flex flex-wrap align-items-end gap-2 mb-3" data-admin-account-search>
      <div><label for="admin-account-query" class="form-label">Search accounts</label><input class="form-control" id="admin-account-query" type="search" name="q" maxlength="120" placeholder="Name or email"></div>
      <button class="btn btn-outline-navy" type="submit">Search</button>
    </form>
    <p class="admin-status" role="status" data-admin-account-status>Loading accounts…</p>
    <div class="admin-submissions" data-admin-account-list></div>
    <nav class="d-flex flex-wrap gap-2 mt-3" data-admin-account-pagination aria-label="Account pages" hidden>
      <button class="btn btn-outline-navy" type="button" data-admin-account-previous>Previous</button>
      <button class="btn btn-outline-navy" type="button" data-admin-account-next>Next</button>
    </nav>`
    : section === "photos" ? `<div class="admin-photo-review-heading mb-3">
      <h2 class="h5 mb-0">Awaiting approval</h2><span class="admin-photo-pending-count" data-admin-photo-count hidden></span>
    </div>
    <p class="admin-status" role="status" data-admin-photo-status>Checking access…</p>
    <div class="admin-photo-submissions" data-admin-photo-submissions></div>`
    : `<div class="cms-toolbar mb-3">
      <div><label class="form-label" for="cms-page-select">Website page</label><select class="form-select" id="cms-page-select" data-cms-page>${cmsPages.map(([key, label]) => `<option value="${key}"${key === page ? " selected" : ""}>${label}</option>`).join("")}</select></div>
      <div class="d-flex flex-wrap gap-2">
        <button class="btn btn-outline-navy" type="button" data-cms-load>Reload page</button>
        <button class="btn btn-primary-navy" type="button" data-cms-save disabled>Save changes</button>
        ${section === "content" ? '<button class="btn btn-outline-navy" type="button" data-cms-import>Import all current pages</button>' : ""}
      </div>
    </div>
    <p class="admin-status" role="status" data-cms-status>Loading page…</p>
    <div class="cms-section-editor-list" data-cms-sections></div>
    <iframe title="Page template loader" data-cms-frame hidden></iframe>`;
  return `<section class="section section-soft"><div class="container py-4 py-lg-5"><div class="admin-dashboard">
    <nav class="admin-navigation" aria-label="Admin pages">
      ${Object.entries(adminSections).map(([key, item]) =>
        `<a href="${adminHref(key, cmsPages.some(([pageKey]) => pageKey === page) ? page : null)}" data-admin-section="${key}"${key === section ? ' aria-current="page"' : ""}><i class="bi bi-${item.icon}" aria-hidden="true"></i>${item.title}${key === "chat" ? supportChatBadgeMarkup() : ""}</a>`).join("")}
    </nav>
    <div class="content-panel">
      <header class="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div><span class="eyebrow">Site administration</span><h1 class="h2 mt-2 mb-2">${title}</h1><p class="mb-0">${description}</p></div>
        ${reviewsSubmissions || ["accounts", "activity"].includes(section) ? `<div class="admin-refresh-controls">${reviewsSubmissions ? '<span class="admin-refresh-countdown" data-admin-countdown aria-label="Live update connection status"></span>' : ""}<button class="btn btn-outline-navy" type="button" data-admin-refresh><i class="bi bi-arrow-clockwise me-2" aria-hidden="true"></i>Refresh</button></div>` : ""}
      </header>
      ${screen}
    </div>
  </div></div></section>`;
}

function adminFormsMarkup() {
  return `<div data-admin-controls hidden>
      <div class="admin-destination-tabs" role="tablist" aria-label="Destinations" data-admin-destinations></div>
      <div class="admin-submission-toolbar">
        <div class="admin-submission-filters" role="group" aria-label="Filter submitted forms by type" data-admin-types></div>
        <div class="admin-submission-sort">
          <label for="admin-sort">Sort by</label>
          <select class="form-select form-select-sm" id="admin-sort">
            <option value="newest">Date added (newest first)</option>
            <option value="oldest">Date added (oldest first)</option>
            <option value="name-asc">Name (A–Z)</option>
            <option value="name-desc">Name (Z–A)</option>
          </select>
        </div>
      </div>
    </div>
    <p class="admin-status" role="status" aria-live="polite" data-admin-status>Checking access…</p>
    <div class="admin-submissions" id="admin-submission-results" data-admin-submissions></div>`;
}
function currentDeparturesPage() {
  return `${pageHero("Explore current journey options", "Live departure dates and availability are not published here. Review the routes below, then confirm dates, conditions, inclusions, and pricing before booking.", photo("photo-1483728642387-6c3bdd6c93e5"))}<section class="page-content"><div class="container"><div class="content-panel mb-4"><h2 class="h4">Availability is confirmed by enquiry</h2><p class="mb-0">Mountain access and travel arrangements can change with conditions. Ask for a current itinerary and written quote for the dates you have in mind.</p></div><div class="row g-4">${trips.map(trip => `<div class="col-md-6 col-lg-4">${tripCard(trip)}</div>`).join("")}</div></div></section>`;
}
function journeyFeedbackPage() {
  const topics = [
    ["Route and pace", "Describe the route you chose, how the walking effort felt, and what you would tell someone considering it."],
    ["Planning information", "Share which details were clear before departure and what you needed to confirm with the trip team."],
    ["Local context", "Reflect on the places, conversations, and customs that shaped your understanding of the region."]
  ];
  return `${pageHero("A thoughtful guide to sharing trip feedback", "Useful reviews help future travellers ask better questions. Keep feedback specific, fair, and grounded in your own experience.", photo("photo-1470071459604-3b5ec3a7fe05"))}<section class="page-content"><div class="container"><div class="row g-4">${topics.map(([title, copy]) => `<div class="col-md-4"><article class="content-panel h-100"><span class="eyebrow">A useful review</span><h2 class="h4 mt-3">${title}</h2><p class="mb-0">${copy}</p></article></div>`).join("")}</div><div class="content-panel mt-4"><h2 class="h4">Sharing feedback</h2><p class="mb-0">There is no review submission service connected to this page. Do not enter personal or booking information here.</p></div></div></section>`;
}
const galleryBatchSize = 8;
const galleryCoverFile = "himachal-spiti-river.jpg";
const galleryPhotos = [
  ["darjeeling-tea-garden.jpg", "Darjeeling tea gardens", "Darjeeling", "Tea terraces across a green hillside in Darjeeling"],
  ["kashmir-baisaran.jpg", "Baisaran Valley", "Kashmir", "A meadow and pine forest beneath the mountains near Pahalgam"],
  ["sikkim-tsomgo.jpg", "Tsomgo Lake", "Sikkim", "Rocky slopes reflected in Tsomgo Lake in East Sikkim"],
  ["sandakphu-ridge.jpg", "Sandakphu ridge", "Sandakphu", "Hillside homes facing the snowy Himalayan ridge at Sandakphu"],
  ["himachal-key-monastery.jpg", "Key Monastery", "Himachal Pradesh", "Key Monastery on a snowy hill in Spiti Valley"],
  ["sandakphu-tonglu-hut.jpg", "Tonglu trekkers’ hut", "Sandakphu", "Trekker hut at Tonglu on the Sandakphu route"],
  ["kashmir-dal-lake.jpg", "Dal Lake", "Kashmir", "Houseboats reflected in Dal Lake in Srinagar"],
  ["sikkim-rumtek-monastery.jpg", "Rumtek Monastery", "Sikkim", "The courtyard of Rumtek Monastery after rain"],
  ["himachal-spiti-river.jpg", "Spiti River", "Himachal Pradesh", "Spiti River winding through a broad valley below snow-capped peaks"],
  ["darjeeling-kanchenjunga.jpg", "Kanchenjunga from Darjeeling", "Darjeeling", "Kanchenjunga rising above layered blue ridges"],
  ["sandakphu-snow.jpg", "Snow on the Singalila range", "Sandakphu", "Snow covering a hillside village at Sandakphu"],
  ["kashmir-pahalgam-trail.jpg", "Pahalgam forest trail", "Kashmir", "A snowy trail between tall pines in Pahalgam"],
  ["himachal-baspa-valley.jpg", "Baspa Valley", "Himachal Pradesh", "Snow along the river in Baspa Valley near Sangla"],
  ["sikkim-enchey-monastery.jpg", "Enchey Monastery", "Sikkim", "Enchey Monastery and its courtyard in Gangtok"],
  ["darjeeling-teascape.jpg", "Darjeeling hills", "Darjeeling", "Sunlight breaking through the clouds above the Darjeeling hills"],
  ["himachal-manali-mountains.jpg", "Mountains near Manali", "Himachal Pradesh", "Snow-covered peaks above a forested valley near Manali"],
  ["sikkim-tsomgo-mist.jpg", "Mist over Tsomgo", "Sikkim", "Clouds drifting down the slopes at Tsomgo Lake"],
  ["himachal-barshaini.jpg", "Barshaini village", "Himachal Pradesh", "Homes on the steep hillside above Parvati Valley"]
].map(([file, title, region, alt], order) => ({ file, src: `images/${file}`, title, region, alt, order }));

function upgradeSavedGallery(key, html) {
  if (key !== "gallery" || typeof html !== "string" || html.includes("data-gallery-layout")) return html;
  const saved = new DOMParser().parseFromString(html, "text/html");
  const byFile = new Map(galleryPhotos.map(item => [item.file, item]));
  const photos = [];
  for (const img of saved.querySelectorAll(".photo-grid img")) {
    const src = img.getAttribute("src");
    if (!src) continue;
    const alt = img.alt.trim();
    const file = src.split(/[?#]/)[0].split("/").at(-1);
    const original = byFile.get(file);
    photos.push(original
      ? { ...original, src, alt: alt || original.alt }
      : { src, title: alt || "Gallery photo", alt });
  }
  if (photos.length === galleryPhotos.length && new Set(photos.map(item => item.file)).size === galleryPhotos.length && photos.every(item => item.file)) {
    photos.sort((first, second) => first.order - second.order);
  }
  return galleryPage(photos.length ? photos : galleryPhotos);
}

function galleryPage(photos = galleryPhotos) {
  const cover = photos.find(item => item.file === galleryCoverFile) || photos[0];
  const coverIndex = photos.indexOf(cover);
  const regions = [...new Set(photos.map(item => item.region).filter(Boolean))].sort((first, second) => first.localeCompare(second));
  const filters = ["", ...regions].map(region => `<button class="gallery-filter" type="button" data-gallery-filter="${escapeHtml(region)}" aria-pressed="${region === ""}" aria-controls="galleryPhotoGrid">${escapeHtml(region || "All photos")}</button>`).join("");
  const cards = photos.map((item, index) => `<button class="gallery-photo gallery-card" type="button" data-gallery-index="${index}" data-gallery-region="${escapeHtml(item.region)}" ${index >= galleryBatchSize ? "hidden" : ""}>
    <img src="${escapeHtml(resolveSiteAsset(item.src))}" alt="${escapeHtml(item.alt)}" loading="lazy" decoding="async">
    <span class="gallery-card-zoom" aria-hidden="true"><i class="bi bi-arrows-angle-expand"></i></span>
    <span class="gallery-card-copy">
      ${item.region ? `<span class="gallery-card-region">${escapeHtml(item.region)}</span>` : ""}
      <strong class="gallery-card-title">${escapeHtml(item.title)}</strong>
    </span>
  </button>`).join("");
  return `<div class="gallery-page" data-gallery-layout>
    <section class="gallery-hero gallery-shell" aria-labelledby="galleryTitle">
      <img class="gallery-hero-image" src="${escapeHtml(resolveSiteAsset(cover.src))}" alt="${escapeHtml(cover.alt)}" fetchpriority="high">
      <div class="gallery-hero-inner">
        <nav class="gallery-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><i class="bi bi-chevron-right" aria-hidden="true"></i><span aria-current="page">Gallery</span></nav>
        <div class="gallery-hero-bottom">
          <div class="gallery-hero-copy">
            <h1 id="galleryTitle">The Himalayas <br>in focus</h1>
            <p>From Darjeeling’s tea gardens to the high valleys of Spiti.</p>
            <a class="gallery-hero-link" href="#gallery-photos">Browse photos <i class="bi bi-arrow-down" aria-hidden="true"></i></a>
          </div>
          <button class="gallery-cover-button" type="button" data-gallery-feature="${coverIndex}" aria-label="Open featured photo, ${escapeHtml(cover.title)}">
            <span class="gallery-cover-copy"><strong>${escapeHtml(cover.title)}</strong>${cover.region ? `<span>${escapeHtml(cover.region)}</span>` : ""}</span>
            <i class="bi bi-arrows-angle-expand" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </section>
    <section class="gallery-collection gallery-shell" id="gallery-photos" aria-labelledby="galleryCollectionTitle">
      <div class="gallery-toolbar">
        <div class="gallery-toolbar-heading"><h2 id="galleryCollectionTitle">Explore the gallery</h2><p data-gallery-result role="status"></p></div>
        <div class="gallery-filters" role="group" aria-label="Filter photos by destination">${filters}</div>
      </div>
      <div class="gallery-card-grid" id="galleryPhotoGrid">${cards}</div>
      <div class="gallery-actions">
        <button class="btn btn-outline-navy gallery-load-more" type="button" data-gallery-load-more>Load more photos <i class="bi bi-plus-lg" aria-hidden="true"></i></button>
        <a class="gallery-credits" href="/images/IMAGE-CREDITS.md">Photo credits <i class="bi bi-arrow-up-right" aria-hidden="true"></i></a>
      </div>
    </section>
    <div class="gallery-lightbox" id="galleryLightbox" hidden aria-hidden="true">
      <div class="gallery-lightbox-dialog" role="dialog" aria-modal="true" aria-label="Photo viewer">
        <button class="gallery-lightbox-close" type="button" data-gallery-close aria-label="Close photo viewer"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        <figure class="gallery-lightbox-figure">
          <img data-gallery-image alt="">
          <figcaption class="gallery-lightbox-footer">
            <div class="gallery-lightbox-copy" aria-live="polite"><strong data-gallery-caption></strong><span data-gallery-location></span></div>
            <div class="gallery-lightbox-controls">
              <button class="gallery-lightbox-nav" type="button" data-gallery-prev aria-label="Previous photo"><i class="bi bi-chevron-left" aria-hidden="true"></i></button>
              <span class="gallery-lightbox-count" data-gallery-count></span>
              <button class="gallery-lightbox-nav" type="button" data-gallery-next aria-label="Next photo"><i class="bi bi-chevron-right" aria-hidden="true"></i></button>
            </div>
          </figcaption>
        </figure>
      </div>
    </div>
  </div>`;
}

function mountButtonRowScrollbar(row, label) {
  row.classList.add("button-scroll-row");
  const scrollbar = document.createElement("input");
  scrollbar.type = "range";
  scrollbar.className = "button-row-scrollbar";
  scrollbar.min = "0";
  scrollbar.hidden = true;
  scrollbar.setAttribute("aria-label", `Scroll ${label}`);
  row.after(scrollbar);

  const events = new AbortController();
  let keepActiveVisible = true;
  const stopAutoPositioning = () => { keepActiveVisible = false; };
  const syncScroll = () => { scrollbar.value = String(Math.round(row.scrollLeft)); };
  const updateScrollbar = () => {
    const overflow = row.scrollWidth - row.clientWidth;
    const shouldShow = mobileAppMedia.matches && row.clientWidth > 0 && overflow > 1;
    scrollbar.hidden = !shouldShow;
    if (!shouldShow) return;
    scrollbar.max = String(overflow);
    scrollbar.style.setProperty("--button-scroll-thumb-width", `${row.clientWidth / row.scrollWidth * 100}%`);
    if (keepActiveVisible) {
      const active = row.querySelector(':scope > [aria-current="page"], :scope > [aria-selected="true"], :scope > [aria-pressed="true"]');
      if (active) {
        const visible = row.getBoundingClientRect();
        const bounds = active.getBoundingClientRect();
        if (bounds.right > visible.right) row.scrollLeft += bounds.right - visible.right + 8;
        else if (bounds.left < visible.left) row.scrollLeft -= visible.left - bounds.left + 8;
      }
    }
    syncScroll();
  };
  row.addEventListener("scroll", syncScroll, { passive: true, signal: events.signal });
  row.addEventListener("pointerdown", stopAutoPositioning, { passive: true, signal: events.signal });
  row.addEventListener("wheel", stopAutoPositioning, { passive: true, signal: events.signal });
  row.addEventListener("focusin", stopAutoPositioning, { signal: events.signal });
  scrollbar.addEventListener("input", () => {
    stopAutoPositioning();
    row.scrollLeft = scrollbar.valueAsNumber;
  }, { signal: events.signal });
  mobileAppMedia.addEventListener("change", updateScrollbar, { signal: events.signal });
  const sizes = new ResizeObserver(updateScrollbar);
  const observeButtons = () => {
    sizes.disconnect();
    sizes.observe(row);
    for (const button of row.children) sizes.observe(button);
    updateScrollbar();
  };
  const buttons = new MutationObserver(observeButtons);
  buttons.observe(row, { childList: true });
  observeButtons();
  return () => {
    sizes.disconnect();
    buttons.disconnect();
    events.abort();
    scrollbar.remove();
  };
}

function setupResponsiveButtonRows() {
  const groups = {
    ".admin-navigation": "admin pages",
    ".admin-destination-tabs": "submission destinations",
    ".admin-submission-filters": "form filters",
    ".gallery-filters": "gallery destinations",
    ".trip-pace-filters": "journey filters",
    ".filter-bar:has(> [data-trip-filter])": "journey filters",
    "#articleFilters": "journal categories",
    ".gear-nav-links": "shop navigation",
    ".gear-categories": "gear categories",
    ".gear-colour-options": "product colours",
    ".gear-buy-actions": "purchase actions",
    ".booking-map-choices": "booking destinations",
    ".trip-guide-prompts": "suggested questions",
    ".ai-chat-suggestions": "assistant suggestions",
    ".hero-buttons": "homepage actions"
  };
  const selectors = Object.keys(groups);
  const selector = selectors.join(", ");
  const mounted = new Map();
  let frame;
  const scan = () => {
    frame = undefined;
    for (const [row, cleanup] of mounted) {
      if (row.isConnected) continue;
      cleanup();
      mounted.delete(row);
    }
    for (const row of document.querySelectorAll(selector)) {
      if (!mounted.has(row)) mounted.set(row, mountButtonRowScrollbar(row, groups[selectors.find(key => row.matches(key))]));
    }
  };
  new MutationObserver(records => {
    if (frame !== undefined) return;
    const changed = records.some(({ addedNodes, removedNodes }) => [...addedNodes, ...removedNodes].some(node =>
      node instanceof Element && (node.matches(selector) || node.querySelector(selector))
    ));
    if (changed) frame = requestAnimationFrame(scan);
  }).observe(document.body, { childList: true, subtree: true });
  scan();
}

function galleryPhotoKey(card) {
  const url = new URL(card.querySelector("img").src);
  const asset = url.pathname.match(/^\/(?:images|api\/site-assets)\/([^/]+)$/);
  return asset?.[1] || `${url.origin === location.origin ? "" : url.origin}${url.pathname}${url.search}`;
}

function galleryReactionAvatar(person) {
  const avatar = document.createElement("img");
  avatar.className = "gallery-reaction-avatar";
  avatar.alt = "";
  avatar.loading = "lazy";
  avatar.decoding = "async";
  avatar.referrerPolicy = "no-referrer";
  if (person.avatarUrl) avatar.addEventListener("error", () => { avatar.src = initialsAvatar(person); }, { once: true });
  avatar.src = person.avatarUrl || initialsAvatar(person);
  return avatar;
}

function setupGalleryReactions(root, cards, tiles, modal, closeViewer) {
  const endpoint = "/api/gallery-reactions";
  const controller = new AbortController();
  const summaries = new Map();
  const pending = new Set();
  const compact = new Intl.NumberFormat(undefined, { notation: "compact" });
  const photoKeys = cards.map(galleryPhotoKey);
  const keys = [...new Set(photoKeys)];
  const bannerImage = root.querySelector(".gallery-hero-image");
  const featuredPhoto = root.querySelector("[data-gallery-feature]");
  const featuredCopy = featuredPhoto?.querySelector(".gallery-cover-copy");
  const defaultCoverIndex = Number(featuredPhoto?.dataset.galleryFeature);
  const bars = [];
  let signedIn = false;
  let unavailable = false;
  let refreshId = 0;
  let detailId = 0;
  let active;
  let kind = "comment";
  let next = null;
  let draft;
  let editing;
  let composerText = "";

  root.insertAdjacentHTML("beforeend", `<dialog class="gallery-reaction-dialog" aria-labelledby="galleryReactionTitle">
    <header><div><h2 id="galleryReactionTitle">Photo activity</h2><p data-reaction-title></p></div><button class="gallery-reaction-close" type="button" aria-label="Close photo activity"><i class="bi bi-x-lg" aria-hidden="true"></i></button></header>
    <div class="gallery-reaction-tabs" role="group" aria-label="Photo activity">
      <button type="button" data-reaction-tab="comment" aria-pressed="true">Comments</button>
      <button type="button" data-reaction-tab="like" aria-pressed="false">Likes</button>
    </div>
    <div class="gallery-reaction-feed"><p data-reaction-empty role="status"></p><ul data-reaction-list></ul><button class="gallery-reaction-more" type="button" hidden>Show more</button></div>
    <form class="gallery-comment-form" hidden>
      <label for="galleryComment">Public comment</label><textarea id="galleryComment" rows="2" maxlength="500" required></textarea>
      <div class="gallery-comment-actions"><button class="btn btn-outline-navy" type="button" data-comment-cancel hidden>Cancel</button><button class="btn btn-primary-navy" type="submit">Post comment</button></div>
    </form>
    <button class="btn btn-outline-navy gallery-reaction-sign-in" type="button" hidden>Sign in to comment</button>
    <p class="gallery-reaction-status" role="status"></p>
  </dialog><p class="visually-hidden" data-gallery-reaction-status role="status"></p>`);
  const dialog = root.querySelector(".gallery-reaction-dialog");
  const list = dialog.querySelector("[data-reaction-list]");
  const empty = dialog.querySelector("[data-reaction-empty]");
  const more = dialog.querySelector(".gallery-reaction-more");
  const form = dialog.querySelector(".gallery-comment-form");
  const field = form.querySelector("textarea");
  let commentDraft;
  getMessageDrafts().then(module => {
    if (!module || !field.isConnected) return;
    commentDraft = module.mountMessageDraft(field, "gallery", { fill: false });
    paintPanel();
  });
  const fieldLabel = form.querySelector("label");
  const submit = form.querySelector('button[type="submit"]');
  const cancelEdit = form.querySelector("[data-comment-cancel]");
  const signIn = dialog.querySelector(".gallery-reaction-sign-in");
  const status = dialog.querySelector(".gallery-reaction-status");
  const galleryStatus = root.querySelector("[data-gallery-reaction-status]");
  const tabs = [...dialog.querySelectorAll("[data-reaction-tab]")];

  async function request(params, change, method = "POST") {
    const response = await fetch(params ? `${endpoint}?${params}` : endpoint, {
      cache: "no-store", signal: controller.signal,
      ...(change && { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(change) })
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      throw Object.assign(new Error(result?.error || "Gallery reactions are temporarily unavailable."), { status: response.status });
    }
    return result;
  }

  function paint({ bar, like, comment }) {
    const summary = summaries.get(bar.dataset.photo);
    for (const [name, button] of [["like", like], ["comment", comment]]) {
      const reaction = summary?.[name];
      const count = reaction?.count || 0;
      button.querySelector("span").textContent = summary ? compact.format(count) : "–";
      button.setAttribute("aria-label", `${name === "like" ? "Like photo" : "View comments"}${summary ? `, ${count} ${name}${count === 1 ? "" : "s"}` : ""}`);
      const preview = bar.querySelector(`[data-gallery-preview="${name}"]`);
      if (preview.dataset.error) continue;
      const people = reaction?.people ?? (reaction?.names || []).map(personName => ({ name: personName }));
      if (!people.length) {
        preview.textContent = summary ? `No ${name}s yet` : unavailable ? "Reactions are temporarily unavailable" : "Loading reactions…";
        continue;
      }
      const avatars = document.createElement("span");
      avatars.className = "gallery-reaction-avatars";
      avatars.append(...people.map(galleryReactionAvatar));
      const label = document.createElement("span");
      label.className = "gallery-reaction-preview-text";
      const names = people.map(person => person.name).join(", ");
      const others = count - people.length;
      label.textContent = `${name === "like" ? "Liked by" : "Comments by"} ${names}${others > 0 ? ` +${others} more` : ""}`;
      preview.replaceChildren(avatars, label);
    }
    like.setAttribute("aria-pressed", String(Boolean(summary?.like.selected)));
    like.setAttribute("aria-disabled", String(pending.has(bar.dataset.photo)));
    like.firstElementChild.className = `bi ${summary?.like.selected ? "bi-heart-fill" : "bi-heart"}`;
  }

  function paintPanel() {
    if (!dialog.open) return;
    const summary = summaries.get(active.photo);
    for (const tab of tabs) {
      const tabKind = tab.dataset.reactionTab;
      tab.setAttribute("aria-pressed", String(tabKind === kind));
      const label = tabKind === "like" ? "Likes" : "Comments";
      tab.textContent = summary ? `${label} ${summary[tabKind].count}` : label;
    }
    form.hidden = kind !== "comment" || !signedIn;
    signIn.hidden = kind !== "comment" || signedIn;
    const busy = pending.has(active.photo);
    field.readOnly = submit.disabled = cancelEdit.disabled = busy;
    if (commentDraft && !form.hidden && !busy && !editing && !active.draftSuggested) {
      active.draftSuggested = true;
      commentDraft.fill();
    }
    for (const button of list.querySelectorAll("[data-comment-edit], [data-comment-delete]")) button.disabled = busy;
  }

  function paintBanner() {
    if (!bannerImage || !featuredPhoto || !featuredCopy) return;
    let featuredIndex = defaultCoverIndex;
    let highestLikes = 0;
    for (const [index, key] of photoKeys.entries()) {
      const likes = summaries.get(key)?.like.count || 0;
      if (likes <= highestLikes) continue;
      featuredIndex = index;
      highestLikes = likes;
    }
    if (featuredIndex === Number(featuredPhoto.dataset.galleryFeature)) return;

    const card = cards[featuredIndex];
    if (!card) return;
    const photo = card.querySelector("img");
    const title = card.querySelector(".gallery-card-title").textContent.trim();
    const region = card.dataset.galleryRegion || "";
    bannerImage.setAttribute("src", photo.getAttribute("src"));
    bannerImage.alt = photo.alt;
    featuredPhoto.dataset.galleryFeature = featuredIndex;
    featuredPhoto.setAttribute("aria-label", `Open featured photo, ${title}`);
    featuredCopy.querySelector("strong").textContent = title;
    const regionLabel = featuredCopy.querySelector("span") || featuredCopy.appendChild(document.createElement("span"));
    regionLabel.textContent = region;
    regionLabel.hidden = !region;
  }

  function paintAll() {
    bars.forEach(paint);
    paintPanel();
    paintBanner();
  }

  async function refresh() {
    const id = ++refreshId;
    try {
      const batches = [];
      for (let index = 0; index < keys.length; index += 20) {
        batches.push(request(new URLSearchParams(keys.slice(index, index + 20).map(photo => ["photo", photo]))));
      }
      const results = await Promise.all(batches);
      if (id !== refreshId || controller.signal.aborted) return;
      signedIn = results[0].signedIn;
      unavailable = false;
      for (const { photos } of results) {
        for (const [photo, summary] of Object.entries(photos)) if (!pending.has(photo)) summaries.set(photo, summary);
      }
    } catch {
      if (id !== refreshId || controller.signal.aborted) return;
      unavailable = true;
    }
    paintAll();
  }

  async function save(photo, change, method) {
    pending.add(photo);
    const version = refreshId;
    paintAll();
    try {
      const result = await request(null, { photo, ...change }, method);
      if (version === refreshId) summaries.set(photo, result.photos[photo]);
    } finally {
      pending.delete(photo);
      if (version !== refreshId && !controller.signal.aborted) refresh();
      paintAll();
    }
  }

  function openSignIn(index, trigger) {
    if (dialog.open) dialog.close();
    if (!modal.hidden) {
      closeViewer();
      trigger = cards[index];
    }
    authPopupController?.open(true, trigger);
  }

  async function toggleLike(controls) {
    const { bar, like } = controls;
    const photo = bar.dataset.photo;
    if (pending.has(photo)) return;
    const summary = summaries.get(photo);
    if (!summary) return;
    if (!signedIn) return openSignIn(Number(bar.dataset.index), like);
    const preview = bar.querySelector('[data-gallery-preview="like"]');
    delete preview.dataset.error;
    galleryStatus.textContent = "";
    const liked = !summary.like.selected;
    if (matchMedia("(hover: none)").matches) bar.dataset.showPreview = "like";
    try {
      await save(photo, { liked });
      if (liked && bar.dataset.photo === photo && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        like.firstElementChild.animate?.([
          { transform: "scale(.75)" }, { transform: "scale(1.5) rotate(-12deg)", offset: .45 }, { transform: "scale(1)" }
        ], { duration: 375, easing: "cubic-bezier(.2, .75, .3, 1)" });
      }
      galleryStatus.textContent = liked ? "Photo liked." : "Like removed.";
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status === 401) return openSignIn(Number(bar.dataset.index), like);
      preview.dataset.error = "true";
      preview.textContent = galleryStatus.textContent = error.message;
    }
  }

  function setCommentEditor(entry, trigger) {
    if (entry && !editing) composerText = field.value;
    if (!entry && editing) field.value = composerText;
    editing = entry ? { id: entry.id, trigger } : null;
    fieldLabel.textContent = editing ? "Edit your comment" : "Public comment";
    submit.textContent = editing ? "Save changes" : "Post comment";
    cancelEdit.hidden = !editing;
    if (entry) {
      field.value = entry.body;
      field.focus();
    }
    commentDraft?.updateLabel();
  }

  function commentError(error, activity, id) {
    if (!dialog.open || active !== activity || controller.signal.aborted) return;
    if (error.status === 401) return openSignIn(activity.index, activity.trigger);
    status.textContent = error.message;
    if (error.status === 404) {
      if (editing?.id === id) setCommentEditor();
      refresh();
      if (kind === "comment") loadEntries();
    }
  }

  async function deleteComment(entry, activity) {
    if (active !== activity || pending.has(activity.photo) || !window.confirm("Delete your comment?")) return;
    status.textContent = "Deleting…";
    try {
      await save(activity.photo, { id: entry.id }, "DELETE");
      if (!dialog.open || active !== activity) return;
      if (editing?.id === entry.id) setCommentEditor();
      status.textContent = "Comment deleted.";
      if (kind === "comment") {
        field.focus({ preventScroll: true });
        loadEntries();
      }
    } catch (error) {
      commentError(error, activity, entry.id);
    }
  }

  async function loadEntries(where = 0) {
    const id = ++detailId;
    const currentKind = kind;
    const activity = active;
    if (!where) list.replaceChildren();
    more.hidden = true;
    empty.textContent = "Loading…";
    try {
      const result = await request(new URLSearchParams({ photo: activity.photo, kind, offset: where }));
      if (id !== detailId || !dialog.open) return;
      for (const entry of result.entries) {
        const item = document.createElement("li");
        const copy = document.createElement("div");
        const heading = document.createElement("div");
        heading.className = "gallery-comment-heading";
        const name = document.createElement("strong");
        name.textContent = entry.name;
        heading.append(name);
        copy.append(heading);
        if (currentKind === "comment") {
          const body = document.createElement("p");
          body.textContent = entry.body;
          copy.append(body);
          if (entry.id) {
            const actions = document.createElement("span");
            actions.className = "gallery-comment-tools";
            actions.innerHTML = `<button type="button" data-comment-edit>Edit</button><button type="button" data-comment-delete>Delete</button>`;
            const edit = actions.querySelector("[data-comment-edit]");
            edit.addEventListener("click", () => {
              status.textContent = "";
              setCommentEditor(entry, edit);
            });
            actions.querySelector("[data-comment-delete]").addEventListener("click", () => deleteComment(entry, activity));
            heading.append(actions);
          }
        }
        item.append(galleryReactionAvatar(entry), copy);
        list.append(item);
      }
      next = result.next;
      more.hidden = next === null;
      empty.textContent = list.children.length ? "" : `No ${currentKind}s yet.`;
      paintPanel();
    } catch (error) {
      if (id !== detailId || !dialog.open || controller.signal.aborted) return;
      empty.textContent = error.message;
      more.hidden = !where;
    }
  }

  function openActivity({ bar, comment }) {
    const index = Number(bar.dataset.index);
    active = { photo: photoKeys[index], index, trigger: comment };
    kind = "comment";
    draft = null;
    setCommentEditor();
    form.reset();
    status.textContent = "";
    dialog.querySelector("[data-reaction-title]").textContent = cards[index].querySelector(".gallery-card-title").textContent;
    dialog.showModal();
    document.body.classList.add("gallery-reaction-open");
    paintPanel();
    loadEntries();
  }

  function addBar(container, index) {
    const bar = document.createElement("div");
    bar.className = "gallery-reaction-bar";
    const id = `galleryReactionPreview${bars.length}`;
    bar.innerHTML = `<button type="button" class="gallery-reaction-button" data-gallery-like aria-pressed="false" aria-describedby="${id}Like"><i class="bi bi-heart" aria-hidden="true"></i><span></span></button>
      <button type="button" class="gallery-reaction-button" data-gallery-comment aria-haspopup="dialog" aria-describedby="${id}Comment"><i class="bi bi-chat" aria-hidden="true"></i><span></span></button>
      <span class="gallery-reaction-preview" data-gallery-preview="like" id="${id}Like" role="tooltip"></span>
      <span class="gallery-reaction-preview" data-gallery-preview="comment" id="${id}Comment" role="tooltip"></span>`;
    const controls = { bar, like: bar.querySelector("[data-gallery-like]"), comment: bar.querySelector("[data-gallery-comment]") };
    controls.like.addEventListener("click", () => toggleLike(controls));
    controls.comment.addEventListener("click", () => openActivity(controls));
    bars.push(controls);
    container.append(bar);
    if (index !== undefined) setPhoto(controls, index);
    return controls;
  }

  function setPhoto(controls, index) {
    controls.bar.dataset.index = index;
    controls.bar.dataset.photo = photoKeys[index];
    delete controls.bar.dataset.showPreview;
    delete controls.bar.querySelector('[data-gallery-preview="like"]').dataset.error;
    paint(controls);
  }

  tiles.forEach((tile, index) => addBar(tile, index));
  const viewerBar = addBar(modal.querySelector(".gallery-lightbox-footer"));
  dialog.querySelector(".gallery-reaction-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    detailId += 1;
    document.body.classList.remove("gallery-reaction-open");
  });
  tabs.forEach(tab => tab.addEventListener("click", () => {
    if (kind === tab.dataset.reactionTab) return;
    kind = tab.dataset.reactionTab;
    status.textContent = "";
    paintPanel();
    loadEntries();
  }));
  more.addEventListener("click", () => loadEntries(next));
  signIn.addEventListener("click", () => openSignIn(active.index, active.trigger));
  cancelEdit.addEventListener("click", () => {
    const trigger = editing?.trigger;
    setCommentEditor();
    status.textContent = "";
    (trigger?.isConnected ? trigger : field).focus({ preventScroll: true });
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const activity = active;
    const id = editing?.id;
    const comment = field.value.trim();
    if (!comment || pending.has(activity.photo)) return;
    if (!id && draft?.comment !== comment) draft = { comment, commentId: crypto.randomUUID() };
    status.textContent = id ? "Saving…" : "Posting…";
    try {
      await save(activity.photo, id ? { id, comment } : draft, id ? "PATCH" : "POST");
      if (!dialog.open || active !== activity) return;
      if (id) setCommentEditor();
      else { draft = null; form.reset(); }
      status.textContent = id ? "Comment updated." : "Comment posted.";
      if (kind === "comment") loadEntries();
    } catch (error) {
      commentError(error, activity, id);
    }
  });
  window.addEventListener("trekking-auth-state", event => {
    signedIn = Boolean(event.detail.user);
    if (!signedIn) setCommentEditor();
    paintPanel();
    if (dialog.open) loadEntries();
    refresh();
  }, { signal: controller.signal });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  }, { signal: controller.signal });
  document.addEventListener("pointerdown", event => {
    for (const { bar } of bars) if (!bar.contains(event.target)) delete bar.dataset.showPreview;
  }, { signal: controller.signal });
  refresh();
  return {
    show: index => setPhoto(viewerBar, index),
    cleanup() {
      controller.abort();
      if (dialog.open) dialog.close();
      document.body.classList.remove("gallery-reaction-open");
    }
  };
}

function setupGalleryLightbox(root) {
  const modal = root.querySelector("#galleryLightbox");
  const thumbs = [...root.querySelectorAll("[data-gallery-index]")];
  if (!modal || !thumbs.length) return;
  const grid = root.querySelector("#galleryPhotoGrid");
  const tiles = thumbs.map(card => {
    const tile = document.createElement("div");
    tile.className = "gallery-tile";
    card.before(tile);
    tile.append(card);
    return tile;
  });
  const filters = [...root.querySelectorAll("[data-gallery-filter]")];
  const resultCount = root.querySelector("[data-gallery-result]");
  const loadMore = root.querySelector("[data-gallery-load-more]");
  const imageEl = modal.querySelector("[data-gallery-image]");
  const caption = modal.querySelector("[data-gallery-caption]");
  const location = modal.querySelector("[data-gallery-location]");
  const count = modal.querySelector("[data-gallery-count]");
  const previous = modal.querySelector("[data-gallery-prev]");
  const next = modal.querySelector("[data-gallery-next]");
  const closeButton = modal.querySelector("[data-gallery-close]");
  let matching = thumbs;
  let shown = galleryBatchSize;
  let viewing = thumbs;
  let current = 0;
  let returnFocus = null;

  function updateGrid() {
    const visible = new Set(matching.slice(0, shown));
    thumbs.forEach((thumb, index) => { tiles[index].hidden = thumb.hidden = !visible.has(thumb); });
    loadMore.hidden = visible.size >= matching.length;
    resultCount.textContent = visible.size < matching.length
      ? `Showing ${visible.size} of ${matching.length} photos`
      : `${matching.length} ${matching.length === 1 ? "photo" : "photos"}`;
  }
  filters.forEach(filter => filter.addEventListener("click", () => {
    const region = filter.dataset.galleryFilter;
    matching = region ? thumbs.filter(thumb => thumb.dataset.galleryRegion === region) : thumbs;
    shown = galleryBatchSize;
    grid.classList.toggle("is-filtered", Boolean(region));
    filters.forEach(button => button.setAttribute("aria-pressed", String(button === filter)));
    updateGrid();
  }));
  loadMore.addEventListener("click", () => {
    const firstNew = matching[shown];
    shown += galleryBatchSize;
    updateGrid();
    firstNew?.focus();
  });

  const show = index => {
    current = (index + viewing.length) % viewing.length;
    const card = viewing[current];
    const thumb = card.querySelector("img");
    imageEl.src = thumb.src.replace(/w=800/, "w=1800");
    imageEl.alt = thumb.alt;
    caption.textContent = card.querySelector(".gallery-card-title").textContent.trim();
    location.textContent = card.dataset.galleryRegion;
    count.textContent = `${current + 1} / ${viewing.length}`;
    previous.disabled = next.disabled = viewing.length < 2;
    reactions?.show(thumbs.indexOf(card));
  };
  const close = () => {
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("gallery-lightbox-open");
    returnFocus?.focus({ preventScroll: true });
  };
  const reactions = featureOn("GALLERY_REACTIONS") ? setupGalleryReactions(root, thumbs, tiles, modal, close) : null;
  const open = (card, collection, trigger) => {
    if (!featureOn("GALLERY_VIEWER")) return;
    returnFocus = trigger;
    viewing = collection;
    show(viewing.indexOf(card));
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("gallery-lightbox-open");
    closeButton.focus();
  };
  thumbs.forEach(card => card.addEventListener("click", () => open(card, matching, card)));
  const feature = root.querySelector("[data-gallery-feature]");
  if (!featureOn("GALLERY_VIEWER")) {
    for (const button of [...thumbs, feature].filter(Boolean)) {
      button.setAttribute("aria-disabled", "true");
      button.tabIndex = -1;
    }
  }
  feature?.addEventListener("click", () => open(thumbs[Number(feature.dataset.galleryFeature)], thumbs, feature));
  modal.addEventListener("click", event => {
    if (event.target === modal || event.target.closest("[data-gallery-close]")) close();
    else if (event.target.closest("[data-gallery-prev]")) show(current - 1);
    else if (event.target.closest("[data-gallery-next]")) show(current + 1);
  });
  modal.addEventListener("keydown", event => {
    if (event.key === "Escape") close();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      show(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
    if (event.key === "Tab") {
      const focusable = [...modal.querySelectorAll("button:not([disabled])")];
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  updateGrid();
  return () => {
    reactions?.cleanup();
    document.body.classList.remove("gallery-lightbox-open");
  };
}
let bookingSessionUser = null;
function applyStoredSiteAssets(root = document, options) {
  const resolve = source => resolveSiteAsset(source, options);
  const attributes = [
    ["src", "img[src], video[src], audio[src], source[src]"],
    ["href", "a[href], link[rel~='icon'][href], link[rel='apple-touch-icon'][href], link[as='image'][href]"],
    ["poster", "video[poster]"],
    ["data-feature-image", "[data-feature-image]"],
    ["data-default-image", "[data-default-image]"]
  ];
  const update = (element, attribute, resolveValue) => {
    const value = element.getAttribute(attribute);
    const resolved = resolveValue(value);
    if (resolved !== value) element.setAttribute(attribute, resolved);
  };
  for (const [attribute, selector] of attributes) {
    root.querySelectorAll(selector).forEach(element => update(element, attribute, resolve));
  }
  root.querySelectorAll("img[srcset], source[srcset]").forEach(element => update(element, "srcset", value =>
    value.replace(/(^|,\s*)(\S+?)(?=\s|,|$)/g, (match, delimiter, source) => `${delimiter}${resolve(source)}`)
  ));
  root.querySelectorAll("[style]").forEach(element => update(element, "style", value =>
    value.replace(/url\(\s*(?:(["'])(.*?)\1|([^)]*?))\s*\)/gi, (match, quote, quoted, unquoted) => {
      const source = quoted ?? unquoted;
      const resolved = resolve(source);
      return resolved === source ? match : `url("${resolved}")`;
    })
  ));
}

const accountEmailFields = 'input[type="email"], input[name="email"], input[autocomplete~="email"]';
const accountPhoneFields = 'input[type="tel"], input[name="phone"], input[autocomplete~="tel"]';
const accountContactFields = `${accountEmailFields}, ${accountPhoneFields}, input[name="name"], input[autocomplete~="name"], input#plannerName`;
const accountFieldValues = new WeakMap();
let formAccount = null;

function isAccountAutofilled(field) {
  return accountFieldValues.get(field) === field.value;
}

function prefillAccountFields(root) {
  for (const field of root.querySelectorAll(accountContactFields)) {
    if (!field.form || field.form.matches("#bookingForm, [data-auth-panel], #authChangeEmail") || field.matches(":disabled, [readonly]")) continue;
    if (!["email", "text", "tel"].includes(field.type)) continue;
    // A null entry records an edit, including a field the visitor intentionally cleared.
    const previousFill = accountFieldValues.get(field);
    if (previousFill === null || (field.value && field.value !== previousFill)) continue;
    const key = field.matches(accountEmailFields) ? "email" : field.matches(accountPhoneFields) ? "phone" : "name";
    const value = formAccount?.[key] || "";
    field.value = value;
    if (value) accountFieldValues.set(field, field.value);
    else accountFieldValues.delete(field);
  }
}

window.addEventListener("trekking-auth-state", event => {
  formAccount = event.detail?.user || null;
  prefillAccountFields(main);
  prefillAccountFields(footer);
});

document.addEventListener("input", event => {
  const field = event.target;
  if (field instanceof HTMLInputElement && field.matches(accountContactFields)) accountFieldValues.set(field, null);
});
document.addEventListener("reset", event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  window.setTimeout(() => {
    if (event.defaultPrevented || !form.isConnected) return;
    form.querySelectorAll(accountContactFields).forEach(field => accountFieldValues.delete(field));
    prefillAccountFields(form);
  }, 0);
});

const pageFormFieldSelector = "input:not(.button-row-scrollbar), textarea, select";

async function loadSiteContent() {
  if (!featureOn("REMOTE_SITE_CONTENT")) return;
  try {
    const response = await fetch(`${siteContentApiBase}/api/site-content`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const { content } = await response.json();
    if (!content || typeof content !== "object") return;
    const previous = [trips, articles, destinations, customerReviews, legalData, profilePortraits, localPhotos, siteAssetUrls];
    if (Array.isArray(content.trips) && content.trips.length) trips = content.trips;
    if (Array.isArray(content.articles) && content.articles.length) articles = content.articles;
    if (Array.isArray(content.destinations) && content.destinations.length) destinations = content.destinations;
    if (Array.isArray(content.customerReviews)) customerReviews = content.customerReviews;
    if (content.legalData && typeof content.legalData === "object") legalData = content.legalData;
    if (content.profilePortraits && typeof content.profilePortraits === "object") profilePortraits = content.profilePortraits;
    if (content.localPhotos && typeof content.localPhotos === "object") localPhotos = content.localPhotos;
    // Bundled media uses the local asset endpoint. Keep remote mappings for media unique to the content store.
    const assets = content.assets && typeof content.assets === "object" ? content.assets : {};
    siteAssetUrls = Object.fromEntries(Object.entries(assets).filter(([source]) => !bundledMedia.has(source)));
    const updated = [trips, articles, destinations, customerReviews, legalData, profilePortraits, localPhotos, siteAssetUrls];
    const changed = updated.some((value, index) => value !== previous[index] && JSON.stringify(value) !== JSON.stringify(previous[index]));
    if (changed && currentRoute() === "booking") {
      const select = main.querySelector("#bookingTrip");
      if (select) syncBookingTripOptions(select);
      bookingMap?.update(trips, destinations);
    } else if (changed && !["admin", "shop"].includes(currentRoute())) {
      const hasFormInput = [...main.querySelectorAll(pageFormFieldSelector)].some(field => {
        if (accountFieldValues.get(field) === null) return true;
        if (isAccountAutofilled(field)) return false;
        return field.matches("#journeyEnquiryForm input[type='checkbox']") ? field.checked : field.value;
      });
      if (!hasFormInput) route();
    }
    applyStoredSiteAssets(document);
    window.dispatchEvent(new Event("trekking-site-content"));
  } catch { /* Keep the bundled page content available if the content API is unreachable. */ }
}

function syncBookingTripOptions(select) {
  const previous = select.value;
  const requested = new URLSearchParams(location.search).get("trip");
  const options = [...select.options];
  const newRequestedTrip = !options.some(option => option.value === requested) && select.selectedIndex === 0;
  if (options.length !== trips.length || trips.some((trip, index) => options[index].value !== trip.slug || options[index].text !== trip.title)) {
    options.forEach(option => option.remove());
    select.append(...trips.map(trip => new Option(trip.title, trip.slug)));
  }
  const preferred = newRequestedTrip && trips.some(trip => trip.slug === requested) ? requested : previous;
  if (trips.some(trip => trip.slug === preferred)) select.value = preferred;
}

function setupBookingMap() {
  const form = main.querySelector("#bookingForm");
  const select = form?.querySelector("#bookingTrip");
  if (!select) return;
  const section = document.createElement("section");
  section.className = "container booking-map-section";
  section.setAttribute("aria-labelledby", "booking-map-heading");
  section.hidden = true;
  (form.closest(".page-content") || form).after(section);
  import("./booking-map.js").then(({ mountBookingMap }) => {
    if (!section.isConnected) return;
    bookingMap = mountBookingMap(section, select, tripDetailHref, slug => routeHref(`destination/${slug}`), { weatherEnabled: featureOn("DESTINATION_WEATHER") });
    bookingMap.update(trips, destinations);
  }).catch(() => {
    if (!section.isConnected) return;
    section.innerHTML = '<h2 class="h3" id="booking-map-heading">Explore our destinations</h2><p role="status">The destination map is temporarily unavailable.</p>';
    section.hidden = false;
  });
}

function setupBookingAccess() {
  const form = main.querySelector("#bookingForm");
  if (!form) return;
  const fields = form.querySelector(".row.g-3");
  const heading = form.querySelector("h2");
  if (!fields || !heading) return;
  let fieldset = form.querySelector("[data-booking-fields]");
  if (!fieldset) {
    fieldset = document.createElement("fieldset");
    fieldset.className = "booking-fields";
    fieldset.dataset.bookingFields = "";
    fields.replaceWith(fieldset);
    fieldset.append(fields);
    const gate = document.createElement("div");
    gate.className = "alert alert-info booking-signin-gate";
    gate.dataset.bookingGate = "";
    gate.innerHTML = `Sign in to fill in and submit a booking request. <button class="btn btn-sm btn-primary-navy ms-2" type="button" data-open-auth>Sign in</button>`;
    heading.insertAdjacentElement("afterend", gate);
  }
  const gate = form.querySelector("[data-booking-gate]");
  const name = form.querySelector("#bookingName");
  const email = form.querySelector("#bookingEmail");
  if (!name || !email) return;
  const submit = form.querySelector('button[type="submit"]');
  const trip = form.querySelector("#bookingTrip");
  const requestedTrip = new URLSearchParams(location.search).get("trip");
  if (trip) {
    if (CSS.supports("appearance", "base-select") && !trip.querySelector("selectedcontent")) {
      trip.insertAdjacentHTML("afterbegin", '<button type="button"><selectedcontent></selectedcontent></button>');
    }
    syncBookingTripOptions(trip);
  }
  if (trip && [...trip.options].some(option => option.value === requestedTrip)) trip.value = requestedTrip;
  const controller = new AbortController();
  bookingAccessController = controller;
  const setUser = user => {
    bookingSessionUser = user || null;
    fieldset.disabled = !bookingSessionUser;
    gate.hidden = Boolean(bookingSessionUser);
    if (bookingSessionUser) {
      name.value = bookingSessionUser.name || "";
      email.value = bookingSessionUser.email || "";
    } else {
      name.value = "";
      email.value = "";
    }
    name.readOnly = Boolean(bookingSessionUser);
    email.readOnly = Boolean(bookingSessionUser);
    if (submit) submit.disabled = !bookingSessionUser;
  };
  setUser(null);
  let sessionUpdated = false;
  fetch("/api/auth/me", { cache: "no-store", signal: controller.signal }).then(response => response.json()).then(result => {
    if (!sessionUpdated && !controller.signal.aborted) setUser(result.user);
  }).catch(() => {});
  window.addEventListener("trekking-auth-state", event => {
    sessionUpdated = true;
    setUser(event.detail?.user || null);
  }, { signal: controller.signal });
}

const activityLabels = {
  copy: "Copy selected text",
  context_menu: "Open the right-click menu",
  image_drag: "Drag an image",
  text_drag: "Drag selected text",
  view_source: "Use a View Source shortcut",
  devtools: "Use a developer tools shortcut"
};
let adminActivityController;

function setupAdminSiteActivity() {
  const list = main.querySelector("[data-site-activity-list]");
  const status = main.querySelector("[data-site-activity-status]");
  const refresh = status && main.querySelector("[data-admin-refresh]");
  adminActivityController = new AbortController();
  const { signal } = adminActivityController;
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  let loading = false;
  let renderedHistory;
  const actor = event => event.email ? `${event.name || "Signed-in visitor"} (${event.email})` : "Anonymous visitor";

  async function load() {
    if (loading || signal.aborted) return;
    loading = true;
    try {
      const response = await fetch(`/api/admin/site-activity${list ? "" : "?latest=1"}`, { cache: "no-store", signal });
      if (!response.ok) throw new Error("Site activity could not be loaded.");
      const { events } = await response.json();
      if (signal.aborted) return;
      const newest = events[0];
      if (newest && newest.id > Number(siteSession.getItem("trekking-site-activity-seen"))) {
        siteSession.setItem("trekking-site-activity-seen", String(newest.id));
        showToast(`${actor(newest)} tried to ${activityLabels[newest.action].toLowerCase()} on ${newest.path}.`, "error");
      }
      if (list) {
        const history = events.map(event => {
          const time = new Date(event.createdAt);
          const name = event.email ? event.name || "Signed-in visitor" : "Anonymous visitor";
          const fallback = event.email ? initialsAvatar({ name }) : "";
          const photo = fallback
            ? `<img class="admin-activity-avatar" src="${escapeHtml(event.avatarUrl || fallback)}" alt="" width="42" height="42" loading="lazy" decoding="async" referrerpolicy="no-referrer"${event.avatarUrl ? ` data-avatar-fallback="${escapeHtml(fallback)}"` : ""}>`
            : '<span class="admin-activity-avatar" aria-hidden="true"><i class="bi bi-person"></i></span>';
          return `<article class="admin-submission-card admin-activity-card">
            ${photo}
            <div class="admin-activity-details">
              <h2 class="h5 mb-1">${activityLabels[event.action]}</h2>
              <p class="admin-activity-actor mb-1"><strong>${escapeHtml(name)}</strong>${event.email ? ` <span class="small text-muted">${escapeHtml(event.email)}</span>` : ""}</p>
              <p class="small text-muted mb-0"><time datetime="${time.toISOString()}">${dateFormat.format(time)}</time> · ${escapeHtml(event.path)}</p>
            </div>
          </article>`;
        }).join("");
        if (renderedHistory !== history) {
          renderedHistory = history;
          list.innerHTML = history;
          list.querySelectorAll("[data-avatar-fallback]").forEach(image => {
            image.addEventListener("error", () => { image.src = image.dataset.avatarFallback; }, { once: true, signal });
          });
        }
        status.textContent = events.length ? "" : "No recent activity has been reported.";
      }
    } catch {
      if (status && !signal.aborted) status.textContent = "Site activity could not be loaded. Try refreshing.";
    } finally {
      loading = false;
    }
  }

  refresh?.addEventListener("click", load, { signal });
  const refreshIfVisible = () => { if (!document.hidden) load(); };
  document.addEventListener("visibilitychange", refreshIfVisible, { signal });
  const timer = window.setInterval(refreshIfVisible, 10_000);
  signal.addEventListener("abort", () => window.clearInterval(timer), { once: true });
  load();
}

function setupAdminAccounts() {
  const search = main.querySelector("[data-admin-account-search]");
  const list = main.querySelector("[data-admin-account-list]");
  const status = main.querySelector("[data-admin-account-status]");
  const refresh = main.querySelector("[data-admin-refresh]");
  const pagination = main.querySelector("[data-admin-account-pagination]");
  const previous = pagination.querySelector("[data-admin-account-previous]");
  const next = pagination.querySelector("[data-admin-account-next]");
  const endpoint = "/api/admin/accounts";
  let page = 1;
  let query = "";
  let hasMore = false;
  let busy = false;
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  const dateLabel = value => Number.isFinite(new Date(value).getTime()) ? dateFormat.format(new Date(value)) : "Unknown";
  const setBusy = value => {
    busy = value;
    list.inert = value;
    refresh.disabled = search.querySelector("button").disabled = value;
    previous.disabled = value || page === 1;
    next.disabled = value || !hasMore;
  };
  const render = accounts => {
    list.innerHTML = accounts.map(account => {
      const email = escapeHtml(account.email);
      const name = escapeHtml(account.name || account.email);
      const blocked = Boolean(account.blocked_until);
      const active = Number(account.active_sessions) || 0;
      return `<article class="admin-submission-card" data-account-id="${escapeHtml(account.id)}" data-account-email="${email}">
        <div class="admin-submission-header">
          <h2 class="h5 mb-0">${name}</h2>
          <span class="admin-status-badge ${blocked ? "is-rejected" : active ? "is-accepted" : ""}">${blocked ? "Blocked" : active ? "Active session" : "Signed out"}</span>
        </div>
        <p class="admin-account-email mb-2">${email} ${account.email_verified ? '<span class="admin-account-verified"><i class="bi bi-check-circle-fill" aria-hidden="true"></i> Verified</span>' : ""}</p>
        <p class="admin-status mb-0">Joined ${dateLabel(account.created_at)} · ${active} active session${active === 1 ? "" : "s"}${blocked ? ` · Blocked until ${dateLabel(account.blocked_until)}` : ""}</p>
        ${account.is_admin ? '<p class="admin-status mb-0">Protected administrator account</p>' : `<div class="admin-submission-actions flex-wrap">
          ${blocked ? '<button class="btn btn-outline-navy btn-sm" type="button" data-account-action="unblock">Unblock</button>' : `<select class="form-select form-select-sm admin-account-duration" aria-label="Block duration for ${name}" data-account-duration>
            <option value="1h">1 hour</option><option value="24h" selected>24 hours</option><option value="7d">7 days</option>
          </select><button class="btn btn-outline-navy btn-sm" type="button" data-account-action="block">Block temporarily</button>`}
          <button class="btn btn-outline-danger btn-sm" type="button" data-account-action="remove">Remove account</button>
        </div>`}
      </article>`;
    }).join("");
  };
  const load = async (targetPage = page, feedback = "") => {
    const response = await fetch(`${endpoint}?${new URLSearchParams({ page: targetPage, q: query })}`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      list.replaceChildren();
      pagination.hidden = true;
      throw new Error(data.error || "Accounts could not be loaded.");
    }
    if (!data.accounts.length && targetPage > 1) return load(targetPage - 1, feedback);
    page = targetPage;
    hasMore = data.hasMore;
    render(data.accounts);
    pagination.hidden = page === 1 && !hasMore;
    status.textContent = [feedback, data.accounts.length
      ? `Page ${page} · ${data.accounts.length} account${data.accounts.length === 1 ? "" : "s"} shown`
      : "No accounts found."].filter(Boolean).join(" ");
  };
  const run = async action => {
    if (busy) return;
    setBusy(true);
    status.classList.remove("text-danger");
    status.textContent = "Updating accounts…";
    try { await action(); }
    catch (error) {
      status.classList.add("text-danger");
      status.textContent = error.message || "The action could not be completed.";
    } finally { setBusy(false); }
  };
  refresh.addEventListener("click", () => run(() => load()));
  previous.addEventListener("click", () => run(() => load(page - 1)));
  next.addEventListener("click", () => run(() => load(page + 1)));
  search.addEventListener("submit", event => {
    event.preventDefault();
    if (busy) return;
    query = String(new FormData(search).get("q")).trim();
    run(() => load(1));
  });
  list.addEventListener("click", event => {
    const button = event.target.closest("[data-account-action]");
    if (!button || busy) return;
    const account = button.closest("[data-account-id]");
    const { accountId, accountEmail } = account.dataset;
    const action = button.dataset.accountAction;
    const duration = account.querySelector("[data-account-duration]");
    if (action === "remove" && !window.confirm(`Remove ${accountEmail} and their profile and gallery data? They will be signed out and can create a new account later.`)) return;
    if (action === "block" && !window.confirm(`Block ${accountEmail} for ${duration.selectedOptions[0].textContent}? Their current sessions will end immediately.`)) return;
    run(async () => {
      const response = await fetch(`${endpoint}/${encodeURIComponent(accountId)}`, action === "remove"
        ? { method: "DELETE" }
        : { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, duration: duration?.value }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "The account could not be updated.");
      await load(page, { remove: "Account removed.", block: "Account blocked.", unblock: "Account unblocked." }[action]);
    });
  });
  run(() => load());
}

function setupAdminDashboard() {
  const status = main.querySelector("[data-admin-status]");
  const submissions = main.querySelector("[data-admin-submissions]");
  const controls = main.querySelector("[data-admin-controls]");
  const destinationTabs = main.querySelector("[data-admin-destinations]");
  const typeFilters = main.querySelector("[data-admin-types]");
  const sort = main.querySelector("#admin-sort");
  if (!status || !submissions || !controls || !destinationTabs || !typeFilters || !sort) return;

  const typeLabels = { booking: "Booking request", planner: "Trip plan", contact: "Contact message", newsletter: "Newsletter signup" };
  const typeOptions = [
    ["all", "All forms"], ["booking", "Bookings"], ["planner", "Trip plans"],
    ["contact", "Contact messages"], ["newsletter", "Newsletter signups"]
  ];
  const typeButtons = new Map();
  const destinationButtons = new Map();
  const nameOrder = new Intl.Collator(undefined, { sensitivity: "base" });
  let activeType = "all";
  let activeDestination = "";
  let currentInquiries = [];

  for (const [type] of typeOptions) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-submission-filter";
    button.addEventListener("click", () => {
      activeType = type;
      render();
    });
    typeFilters.append(button);
    typeButtons.set(type, button);
  }

  const buildDestinationTabs = () => {
    const options = [["", "All destinations"], ...destinations.map(({ slug, title }) => [slug, title]), [null, "No destination"]];
    if (!options.some(([slug]) => slug === activeDestination)) activeDestination = "";
    destinationTabs.replaceChildren();
    destinationButtons.clear();
    options.forEach(([slug, label], index) => {
      const button = document.createElement("button");
      button.className = "admin-destination-tab";
      button.type = "button";
      button.id = `admin-destination-tab-${index}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", submissions.id);
      button.addEventListener("click", () => {
        activeDestination = slug;
        render();
      });
      destinationTabs.append(button);
      destinationButtons.set(slug, { button, label });
    });
  };
  destinationTabs.addEventListener("keydown", event => {
    const tabs = [...destinationTabs.children];
    const index = tabs.indexOf(event.target);
    const next = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (index < 0 || next === undefined) return;
    event.preventDefault();
    tabs[next].click();
    tabs[next].focus();
  });
  sort.addEventListener("change", () => render());

  const inquiryDestinations = inquiry => {
    const place = String(inquiry.place || "").trim().toLowerCase();
    const destination = place && destinations.find(({ slug, title }) => slug === place || title.toLowerCase() === place);
    if (destination) return [destination.slug];
    const trip = trips.find(item => item.slug === inquiry.trip || item.title === inquiry.tripName);
    return Array.isArray(trip?.destinations) ? trip.destinations.filter(slug => destinationButtons.has(slug)) : [];
  };
  const compareDates = (left, right, newestFirst) => {
    const leftDate = Date.parse(left.createdAt);
    const rightDate = Date.parse(right.createdAt);
    if (Number.isNaN(leftDate)) return Number.isNaN(rightDate) ? 0 : 1;
    if (Number.isNaN(rightDate)) return -1;
    return newestFirst ? rightDate - leftDate : leftDate - rightDate;
  };
  const compareInquiries = (left, right) => {
    if (sort.value === "name-asc" || sort.value === "name-desc") {
      const leftName = String(left.name || "").trim();
      const rightName = String(right.name || "").trim();
      if (Boolean(leftName) !== Boolean(rightName)) return leftName ? -1 : 1;
      const difference = nameOrder.compare(leftName, rightName);
      if (difference) return sort.value === "name-asc" ? difference : -difference;
    }
    return compareDates(left, right, sort.value !== "oldest");
  };

  const addDetail = (list, label, value) => {
    if (value === undefined || value === null || String(value).trim() === "") return;
    const row = document.createElement("div");
    row.className = "admin-detail";
    const term = document.createElement("strong");
    term.textContent = `${label}:`;
    const detail = document.createElement("span");
    detail.textContent = String(value);
    row.append(term, detail);
    list.append(row);
  };

  const render = () => {
    const records = currentInquiries.map(inquiry => ({ inquiry, slugs: inquiryDestinations(inquiry) }));
    const matchesDestination = ({ slugs }, selected) => selected === "" || (selected === null ? slugs.length === 0 : slugs.includes(selected));
    const matchesType = ({ inquiry }, selected) => selected === "all" || inquiry.type === selected;
    const matchingType = records.filter(record => matchesType(record, activeType));
    for (const [slug, { button, label }] of destinationButtons) {
      const count = matchingType.filter(record => matchesDestination(record, slug)).length;
      const selected = slug === activeDestination;
      button.textContent = `${label} (${count})`;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      if (selected) submissions.setAttribute("aria-labelledby", button.id);
    }
    const matchingDestination = records.filter(record => matchesDestination(record, activeDestination));
    for (const [type, label] of typeOptions) {
      const count = matchingDestination.filter(record => matchesType(record, type)).length;
      const button = typeButtons.get(type);
      button.setAttribute("aria-pressed", String(type === activeType));
      button.textContent = `${label} (${count})`;
    }
    submissions.replaceChildren();
    const visibleInquiries = matchingDestination
      .filter(record => matchesType(record, activeType))
      .sort((left, right) => compareInquiries(left.inquiry, right.inquiry));
    if (!visibleInquiries.length) {
      status.textContent = currentInquiries.length ? "No submitted forms match these filters." : "No submitted forms yet.";
      return;
    }
    status.textContent = `Showing ${visibleInquiries.length} submitted form${visibleInquiries.length === 1 ? "" : "s"}.`;
    for (const { inquiry, slugs } of visibleInquiries) {
      const card = document.createElement("article");
      card.className = "admin-submission-card";
      const header = document.createElement("div");
      header.className = "admin-submission-header";
      const heading = document.createElement("h2");
      heading.className = "h5 mb-1";
      heading.textContent = inquiry.type === "newsletter" ? "Newsletter signup" : inquiry.tripName || inquiry.place || inquiry.interest || (inquiry.type === "planner" ? "Trip planning request" : inquiry.type === "contact" ? "Contact enquiry" : "Booking request");
      const typeBadge = document.createElement("span");
      typeBadge.className = `admin-form-type is-${inquiry.type || "other"}`;
      typeBadge.textContent = typeLabels[inquiry.type] || "Other form";
      const badge = document.createElement("span");
      badge.className = `admin-status-badge is-${inquiry.status || "received"}`;
      badge.textContent = inquiry.status || "received";
      header.append(typeBadge, heading, badge);
      const meta = document.createElement("p");
      meta.className = "admin-submission-meta";
      const created = inquiry.createdAt ? new Date(inquiry.createdAt).toLocaleString() : "Date unavailable";
      meta.textContent = `Ref ${inquiry.reference} · ${created}`;
      const details = document.createElement("div");
      details.className = "admin-submission-details";
      addDetail(details, "Name", inquiry.name);
      addDetail(details, "Email", inquiry.email);
      addDetail(details, "Phone", inquiry.phone);
      if (inquiry.type === "contact" || inquiry.type === "booking") {
        const places = inquiry.place || slugs.map(slug => destinationButtons.get(slug)?.label).join(", ");
        addDetail(details, "Destination", places);
      }
      addDetail(details, "Preferred month", inquiry.date || inquiry.dates);
      addDetail(details, "Travellers", inquiry.guests || inquiry.people);
      addDetail(details, "Travel style", inquiry.style);
      addDetail(details, "Interest", inquiry.interest);
      addDetail(details, "Message", inquiry.message);
      const actions = document.createElement("div");
      actions.className = "admin-submission-actions";
      for (const [nextStatus, label, className] of inquiry.type === "newsletter" ? [] : [["accepted", "Accept", "btn-primary-navy"], ["rejected", "Reject", "btn-outline-navy"]]) {
        if (inquiry.status === nextStatus && !featureOn("DECISION_EMAILS")) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = `btn btn-sm ${className}`;
        button.textContent = inquiry.status === nextStatus ? "Resend message" : label;
        button.disabled = false;
        button.addEventListener("click", async () => {
          actions.querySelectorAll("button").forEach(item => { item.disabled = true; });
          status.textContent = `Saving ${nextStatus} decision…`;
          try {
            const result = await postLocalRequest(`/api/admin/inquiries/${encodeURIComponent(inquiry.reference)}`, { status: nextStatus, resend: inquiry.status === nextStatus }, "PATCH");
            if (controls.hidden) return;
            const updated = currentInquiries.find(item => item.reference === inquiry.reference);
            if (updated) Object.assign(updated, { status: result.status, reviewedAt: result.reviewedAt });
            render();
            status.textContent = result.notificationMessage || `Saved decision: ${result.status}.`;
          } catch (error) {
            status.textContent = error.message || "The review decision could not be saved.";
            actions.querySelectorAll("button").forEach(item => { item.disabled = item.dataset.status === inquiry.status; });
          }
        });
        button.dataset.status = nextStatus;
        actions.append(button);
      }
      card.append(header, meta, details);
      if (inquiry.type !== "newsletter") card.append(actions);
      submissions.append(card);
    }
  };

  let loading = false;
  const load = async () => {
    if (loading) return;
    loading = true;
    status.textContent = "Loading submitted forms…";
    try {
      const response = await fetch("/api/admin/inquiries", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401 || response.status === 403) {
        controls.hidden = true;
        currentInquiries = [];
        submissions.removeAttribute("role");
        submissions.removeAttribute("aria-labelledby");
        submissions.removeAttribute("tabindex");
        submissions.replaceChildren();
      }
      if (response.status === 401) {
        status.textContent = result.error || "Sign in with your admin account to view submissions.";
        const signIn = document.createElement("button");
        signIn.className = "btn btn-primary-navy mt-2";
        signIn.type = "button";
        signIn.dataset.openAuth = "";
        signIn.textContent = "Sign in";
        submissions.append(signIn);
        return;
      }
      if (!response.ok) throw new Error(result.error || "Submitted forms could not be loaded.");
      currentInquiries = Array.isArray(result.inquiries) ? result.inquiries : [];
      submissions.setAttribute("role", "tabpanel");
      submissions.tabIndex = 0;
      render();
      controls.hidden = false;
    } catch (error) {
      status.textContent = error.message || "Submitted forms could not be loaded.";
    } finally {
      loading = false;
    }
  };
  buildDestinationTabs();
  window.addEventListener("trekking-site-content", () => {
    if (!controls.isConnected) return;
    buildDestinationTabs();
    if (!controls.hidden) render();
  }, { once: true });
  setupAdminLiveUpdates(load);
}

function setupAdminPhotoReview() {
  const photoStatus = main.querySelector("[data-admin-photo-status]");
  const photoSubmissions = main.querySelector("[data-admin-photo-submissions]");
  const photoCount = main.querySelector("[data-admin-photo-count]");
  const loadTravelPhotos = async () => {
    photoStatus.textContent = "Loading photo submissions…";
    try {
      const response = await fetch("/api/admin/travel-photos", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401 || response.status === 403) {
        photoSubmissions.replaceChildren();
        photoCount.hidden = true;
        if (response.status === 401) {
          const signIn = document.createElement("button");
          signIn.className = "btn btn-primary-navy";
          signIn.type = "button";
          signIn.dataset.openAuth = "";
          signIn.textContent = "Sign in";
          photoSubmissions.append(signIn);
        }
      }
      if (!response.ok) throw new Error(result.error || "Photo submissions could not be loaded.");
      const photos = Array.isArray(result.photos) ? result.photos : [];
      photoCount.textContent = String(photos.length);
      photoCount.hidden = false;
      photoSubmissions.replaceChildren();
      photoStatus.textContent = photos.length ? `${photos.length} photo${photos.length === 1 ? "" : "s"} waiting for approval.` : "No traveller photos are waiting for approval.";
      for (const photoItem of photos) {
        const card = document.createElement("article"); card.className = "admin-photo-card";
        const image = document.createElement("img"); image.src = photoItem.imageUrl; image.alt = photoItem.caption || "Photo awaiting approval"; image.loading = "lazy";
        const content = document.createElement("div"); content.className = "admin-photo-card-content";
        const title = document.createElement("h3"); title.textContent = photoItem.caption || photoItem.location || "Traveller photo";
        const meta = document.createElement("p"); meta.className = "admin-submission-meta"; meta.textContent = `${photoItem.uploader_name || "Member"} · ${photoItem.uploader_email || ""} · ${photoItem.created_at ? new Date(photoItem.created_at).toLocaleString() : ""}`;
        const location = document.createElement("p"); location.textContent = photoItem.location || "No location provided.";
        const actions = document.createElement("div"); actions.className = "admin-submission-actions";
        for (const [decision, label, style] of [["approved", "Approve photo", "btn-primary-navy"], ["rejected", "Reject photo", "btn-outline-navy"]]) {
          const button = document.createElement("button"); button.type = "button"; button.className = `btn btn-sm ${style}`; button.textContent = label;
          button.addEventListener("click", async () => {
            actions.querySelectorAll("button").forEach(item => { item.disabled = true; });
            photoStatus.textContent = decision === "approved" ? "Approving photo…" : "Rejecting photo…";
            try {
              const result = await postLocalRequest(`/api/admin/travel-photos/${encodeURIComponent(photoItem.id)}`, { status: decision }, "PATCH");
              photoStatus.textContent = result.status === "approved" ? "Photo approved and added to the members gallery." : "Photo rejected and kept out of the members gallery.";
              await loadTravelPhotos();
            } catch (error) { photoStatus.textContent = error.message || "The photo review could not be saved."; actions.querySelectorAll("button").forEach(item => { item.disabled = false; }); }
          });
          actions.append(button);
        }
        content.append(title, meta, location, actions); card.append(image, content); photoSubmissions.append(card);
      }
    } catch (error) { photoStatus.textContent = error.message || "Photo submissions could not be loaded."; }
  };

  setupAdminLiveUpdates(loadTravelPhotos);
}

function setupAdminLiveUpdates(load) {
  const refresh = main.querySelector("[data-admin-refresh]");
  const liveIndicator = main.querySelector("[data-admin-countdown]");
  liveIndicator.hidden = !featureOn("LIVE_UPDATES");
  liveIndicator.innerHTML = '<i class="bi bi-broadcast" aria-hidden="true"></i><span data-admin-live-state></span>';
  const liveState = liveIndicator.querySelector("[data-admin-live-state]");
  let loading = false;
  const refreshPage = async () => {
    if (loading || !refresh.isConnected) return;
    loading = true;
    refresh.disabled = true;
    try { await load(); }
    finally {
      loading = false;
      refresh.disabled = false;
    }
  };
  refresh.addEventListener("click", refreshPage);
  window.addEventListener("trekking-auth-state", refreshPage);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshPage(); });

  let liveSocket = null;
  let reconnectDelay = 1_000;
  let reconnectTimer = 0;
  let fallbackTimer = 0;
  let leavingPage = false;
  const setLiveState = (message, connected = false) => {
    liveState.textContent = message;
    liveIndicator.classList.toggle("is-connected", connected);
  };
  const connectLiveUpdates = () => {
    if (!featureOn("LIVE_UPDATES") || leavingPage || !refresh.isConnected) return;
    setLiveState("Connecting live updates…");
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const socket = new WebSocket(`${protocol}//${location.host}/api/admin/events`);
    liveSocket = socket;
    socket.addEventListener("open", () => {
      reconnectDelay = 1_000;
      setLiveState("Live updates", true);
      refreshPage();
    });
    socket.addEventListener("message", event => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "submissions_changed") refreshPage();
      } catch { /* Ignore malformed events; the fallback refresh will reconcile state. */ }
    });
    socket.addEventListener("close", () => {
      if (leavingPage || socket !== liveSocket || !refresh.isConnected) return;
      setLiveState("Reconnecting…");
      reconnectTimer = window.setTimeout(connectLiveUpdates, reconnectDelay);
      reconnectDelay = Math.min(reconnectDelay * 2, 30_000);
    });
    socket.addEventListener("error", () => socket.close());
  };
  const startLiveUpdates = () => {
    leavingPage = false;
    reconnectDelay = 1_000;
    fallbackTimer = window.setInterval(() => {
      if (!document.hidden && liveSocket?.readyState !== WebSocket.OPEN) refreshPage();
    }, 30_000);
    connectLiveUpdates();
    refreshPage();
  };
  window.addEventListener("pagehide", () => {
    leavingPage = true;
    window.clearTimeout(reconnectTimer);
    window.clearInterval(fallbackTimer);
    liveSocket?.close(1000, "Page closed");
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted) startLiveUpdates();
  });
  startLiveUpdates();
}

function setupSitePageEditor(section) {
  const select = main.querySelector("[data-cms-page]");
  const editor = main.querySelector("[data-cms-sections]");
  const status = main.querySelector("[data-cms-status]");
  const frame = main.querySelector("[data-cms-frame]");
  const loadButton = main.querySelector("[data-cms-load]");
  const saveButton = main.querySelector("[data-cms-save]");
  const importButton = main.querySelector("[data-cms-import]");
  if (!select || !editor || !status || !frame) return;
  const imageProtocols = ["http:", "https:"];
  const linkProtocols = [...imageProtocols, "mailto:", "tel:"];
  let editorEntries = [];
  let loadedKey = "";
  let dirty = false;
  const warnBeforeLeaving = event => {
    event.preventDefault();
    event.returnValue = true;
  };
  const setDirty = value => {
    dirty = value;
    if (dirty) window.addEventListener("beforeunload", warnBeforeLeaving);
    else window.removeEventListener("beforeunload", warnBeforeLeaving);
  };
  editor.addEventListener("input", () => setDirty(true));
  const setBusy = busy => {
    select.disabled = busy;
    loadButton.disabled = busy;
    if (importButton) importButton.disabled = busy;
    saveButton.disabled = busy || !loadedKey;
    editor.inert = busy;
  };
  const setStatus = (message, isError = false) => {
    status.textContent = message;
    status.classList.toggle("text-danger", isError);
    status.classList.toggle("text-success", !isError);
  };
  const getPage = key => cmsPages.find(page => page[0] === key);
  const loadTemplate = async key => {
    const page = getPage(key);
    if (!page) throw new Error("Choose a page first.");
    setStatus(`Loading ${page[1]} template…`);
    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("The page template took too long to load.")), 25_000);
      frame.addEventListener("load", () => { window.clearTimeout(timeout); resolve(); }, { once: true });
      frame.src = `/${page[2]}?cms-import=${Date.now()}`;
    });
    await frame.contentWindow.__trekkingContentReady;
    const html = key === "site-footer"
      ? frame.contentWindow.__trekkingFooterTemplateHtml
      : frame.contentWindow.__trekkingPageTemplateHtml;
    if (typeof html !== "string" || !html.trim()) throw new Error("The page template was not generated.");
    return sanitizePageHtml(html);
  };
  const cleanEditorMarkup = root => {
    root.querySelectorAll("script, iframe, object, embed, grammarly-extension, superhuman-go-underlines, [data-grammarly-shadow-root]").forEach(node => node.remove());
    root.querySelectorAll("*").forEach(node => {
      [...node.attributes].forEach(attribute => {
        if (/^on/i.test(attribute.name) || ((attribute.name === "href" || attribute.name === "src") && /^\s*javascript:/i.test(attribute.value))) node.removeAttribute(attribute.name);
      });
      if (node.hasAttribute("data-cms-editable")) {
        node.removeAttribute("data-cms-editable");
        node.removeAttribute("contenteditable");
      }
      if (node.hasAttribute("data-cms-added-label")) {
        node.removeAttribute("data-cms-added-label");
        node.removeAttribute("aria-label");
      }
      if (node.hasAttribute("data-cms-preview-disabled")) {
        node.disabled = false;
        node.removeAttribute("disabled");
        node.removeAttribute("data-cms-preview-disabled");
      }
      node.removeAttribute("data-cms-image-index");
      node.removeAttribute("data-cms-picture-source-index");
      node.removeAttribute("data-cms-link-index");
    });
  };
  const renderSections = html => {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    updateSavedBookingEmail(parsed.body, html);
    editor.replaceChildren();
    editorEntries = [];
    [...parsed.body.childNodes].forEach(node => {
      if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) {
        editorEntries.push({ staticHtml: node.textContent });
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        editorEntries.push({ staticHtml: node.nodeType === Node.COMMENT_NODE ? `<!--${node.data}-->` : node.textContent });
        return;
      }
      const markup = document.importNode(node, true);
      cleanEditorMarkup(markup);
      editorEntries.push({ markup });
      const titleNode = markup.querySelector("h1,h2,h3,h4,h5,h6,.eyebrow");
      const title = titleNode?.textContent.replace(/\s+/g, " ").trim().slice(0, 90) || "Page section";
      const card = document.createElement("article");
      card.className = "cms-section-card";
      const heading = document.createElement("h3");
      heading.className = "cms-section-card-title";
      heading.textContent = title;
      card.append(heading);
      if (section === "content") {
        const textSelector = "h1,h2,h3,h4,h5,h6,p,li,blockquote,figcaption,label,.eyebrow,.journey-badge,.experience-badge,a.btn,a.text-link";
        [...markup.querySelectorAll(textSelector)]
          .filter(candidate => candidate.textContent.trim() && !candidate.querySelector(textSelector))
          .forEach((candidate, index) => {
            candidate.setAttribute("contenteditable", "plaintext-only");
            candidate.setAttribute("data-cms-editable", "true");
            if (!candidate.hasAttribute("aria-label")) {
              candidate.setAttribute("aria-label", `Edit text ${index + 1}`);
              candidate.setAttribute("data-cms-added-label", "");
            }
          });
        if (!markup.querySelector("[data-cms-editable]")) return;
        markup.querySelectorAll("input,select,textarea,button").forEach(control => {
          if (!control.disabled) {
            control.disabled = true;
            control.setAttribute("data-cms-preview-disabled", "true");
          }
        });
        const preview = document.createElement("div");
        preview.className = "cms-section-preview";
        preview.addEventListener("click", event => {
          if (event.target.closest("a,button")) event.preventDefault();
        });
        preview.addEventListener("submit", event => event.preventDefault());
        preview.append(markup);
        card.append(preview);
        editor.append(card);
        return;
      }
      const mediaFields = document.createElement("div");
      mediaFields.className = "cms-section-media-fields";
      const addMediaField = (labelText, value, onInput, protocols) => {
        const label = document.createElement("label");
        label.className = "cms-section-media-field";
        const labelCopy = document.createElement("span");
        labelCopy.textContent = labelText;
        const input = document.createElement("input");
        input.className = "form-control";
        input.type = "text";
        input.value = value || "";
        input.addEventListener("input", () => {
          const valid = !protocols || isPageEditorUrl(input.value, protocols);
          input.setCustomValidity(valid ? "" : "Enter a valid site path or an approved URL.");
          if (valid) onInput(input.value);
        });
        label.append(labelCopy, input);
        mediaFields.append(label);
      };
      const images = section === "images" ? [...markup.querySelectorAll("img:not([data-gallery-image])")] : [];
      if (section === "images" && markup.matches(".page-hero")) {
        const imageUrl = markup.style.getPropertyValue("--page-image").match(/^url\((['"]?)(.*)\1\)$/)?.[2];
        addMediaField("Hero image URL", imageUrl, value => {
          const url = value.trim();
          markup.classList.toggle("has-image", Boolean(url));
          if (url) markup.style.setProperty("--page-image", `url(${JSON.stringify(url)})`);
          else markup.style.removeProperty("--page-image");
        }, imageProtocols);
      }
      images.forEach((image, imageIndex) => {
        const thumbnail = document.createElement("img");
        thumbnail.className = "cms-image-thumbnail";
        thumbnail.loading = "lazy";
        thumbnail.alt = "";
        const updateThumbnail = value => {
          const src = value.trim();
          thumbnail.hidden = !src;
          if (src) thumbnail.setAttribute("src", src);
          else thumbnail.removeAttribute("src");
        };
        updateThumbnail(image.getAttribute("src") || "");
        mediaFields.append(thumbnail);
        addMediaField(`Image ${imageIndex + 1} URL`, image.getAttribute("src"), value => {
          if (value.trim()) image.setAttribute("src", value.trim());
          else image.removeAttribute("src");
          updateThumbnail(value);
        }, imageProtocols);
        addMediaField(`Image ${imageIndex + 1} alt text`, image.getAttribute("alt"), value => image.setAttribute("alt", value));
        const picture = image.closest("picture");
        [...(picture?.querySelectorAll("source") || [])].forEach((source, sourceIndex) => {
          addMediaField(`Image ${imageIndex + 1} responsive source ${sourceIndex + 1}`, source.getAttribute("srcset"), value => {
            if (value.trim()) source.setAttribute("srcset", value.trim());
            else source.removeAttribute("srcset");
          });
        });
      });
      const links = section === "links" ? markup.querySelectorAll("a") : [];
      [...links].forEach((link, linkIndex) => {
        addMediaField(`Link ${linkIndex + 1} URL`, link.getAttribute("href"), value => {
          if (value.trim()) link.setAttribute("href", value.trim());
          else link.removeAttribute("href");
        }, linkProtocols);
        addMediaField(`Link ${linkIndex + 1} button / link text`, link.textContent.replace(/\s+/g, " ").trim(), value => {
          const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
          const textNodes = [];
          while (walker.nextNode()) {
            if (!walker.currentNode.parentElement?.closest("i,svg,[aria-hidden='true']")) textNodes.push(walker.currentNode);
          }
          if (textNodes.length) {
            textNodes[0].textContent = value;
            textNodes.slice(1).forEach(textNode => { textNode.textContent = ""; });
          } else link.insertBefore(document.createTextNode(value), link.firstChild);
        });
      });
      if (!mediaFields.childElementCount) return;
      card.append(mediaFields);
      editor.append(card);
    });
    if (!editor.childElementCount) {
      const notice = document.createElement("p");
      notice.textContent = `This page has no editable ${section === "content" ? "text" : section}.`;
      editor.append(notice);
    }
  };
  const getEditedContent = () => editorEntries.map(entry => {
    if (entry.staticHtml !== undefined) return entry.staticHtml;
    const clone = entry.markup.cloneNode(true);
    cleanEditorMarkup(clone);
    return clone.outerHTML;
  }).join("");
  const loadPage = async key => {
    const response = await fetch(`/api/site-pages?key=${encodeURIComponent(key)}`, { cache: "no-store" });
    if (response.ok) {
      const result = await response.json();
      const savedHtml = await sanitizePageHtml(result.page?.html);
      const html = upgradeSavedGallery(key, savedHtml);
      if (!isCurrentSitePageOverride(key, html)) {
        renderSections(await loadTemplate(key));
        setStatus("The saved layout is older than the current template. Review the current template before saving.");
        return;
      }
      renderSections(html);
      setStatus(html !== savedHtml
        ? "Loaded saved photos into the current gallery layout."
        : `Loaded saved content. Last updated ${new Date(result.page.updatedAt).toLocaleString()}.`);
      return;
    }
    if (response.status !== 404 && response.status !== 503) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || "Could not load saved content.");
    }
    renderSections(await loadTemplate(key));
    setStatus("This page has not been imported yet. Review its sections, then save it.");
  };
  const selectPage = async () => {
    if (dirty && !window.confirm("Discard your unsaved changes?")) {
      select.value = loadedKey;
      return;
    }
    setDirty(false);
    const key = select.value;
    loadedKey = "";
    editor.replaceChildren();
    editorEntries = [];
    setBusy(true);
    const url = new URL(location.href);
    url.searchParams.set("page", key);
    history.replaceState(history.state, "", url);
    main.querySelectorAll("[data-admin-section]").forEach(link => {
      link.href = adminHref(link.dataset.adminSection, key);
    });
    setStatus("Loading page…");
    try {
      await loadPage(key);
      loadedKey = key;
    } catch (error) { setStatus(error.message, true); }
    finally { setBusy(false); }
  };
  loadButton.addEventListener("click", selectPage);
  select.addEventListener("change", selectPage);
  saveButton.addEventListener("click", async () => {
    if (!loadedKey) return;
    const invalidInput = editor.querySelector("input:invalid");
    if (invalidInput) {
      invalidInput.reportValidity();
      return;
    }
    setBusy(true);
    try {
      const html = await sanitizePageHtml(getEditedContent());
      const response = await fetch("/api/admin/site-pages", {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pages: [{ key: loadedKey, html }] })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this page.");
      sitePageOverrides.set(loadedKey, html);
      setDirty(false);
      setStatus("Page saved. Visitors will see this content on their next page load.");
    } catch (error) { setStatus(error.message, true); }
    finally { setBusy(false); }
  });
  importButton?.addEventListener("click", async () => {
    if (!window.confirm("Import the current templates for all website pages? This replaces saved edits.")) return;
    setBusy(true);
    const pages = [];
    try {
      for (let index = 0; index < cmsPages.length; index += 1) {
        const [key, label] = cmsPages[index];
        setStatus(`Importing ${index + 1} of ${cmsPages.length}: ${label}…`);
        pages.push({ key, html: await loadTemplate(key) });
      }
      for (let offset = 0; offset < pages.length; offset += 4) {
        const response = await fetch("/api/admin/site-pages", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pages: pages.slice(offset, offset + 4) })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not save imported pages.");
      }
      pages.forEach(page => sitePageOverrides.set(page.key, page.html));
      setDirty(false);
      renderSections(pages.find(({ key }) => key === select.value).html);
      loadedKey = select.value;
      setStatus(`Imported ${pages.length} website pages.`);
    } catch (error) { setStatus(error.message, true); }
    finally { setBusy(false); }
  });
  selectPage();
}

function currentRoute() {
  return main.dataset.staticPage || (location.hash.startsWith("#/") ? location.hash.slice(2).split("?")[0].replace(/\/$/, "") : "");
}

function publicPageMarkup(path) {
  const [section, slug] = path.split("/");
  if (!path) return homePage();
  if (["destinations", "packages", "trekking", "weekend-trips"].includes(path)) return collectionPage(path);
  if (section === "destination") return destinationDetail(slug);
  if (section === "hotels") {
    const destination = destinations.find(item => item.slug === slug);
    if (destination) return destinationHotelsPage(destination);
  }
  if (section === "trip") return tripDetail(slug);
  if (section === "legal" && Object.hasOwn(legalData, slug)) return legalPage(slug);
  switch (path) {
    case "about": return aboutPage();
    case "contact": return contactPage();
    case "planner": return plannerPage();
    case "booking": return bookingPage();
    case "departures": return currentDeparturesPage();
    case "reviews": return reviewsPage();
    case "gallery": return galleryPage();
    case "community-photos": return communityPhotosPage();
    case "blog": return blogPage();
    case "blog/article": return articlePage();
    case "faq": return faqPage();
  }
}

function loadSitePageOverride(path) {
  const key = path || "home";
  if (!featureOn("STORED_PAGE_CONTENT") || path === "admin" || !cmsPages.some(page => page[0] === key) || sitePageOverrides.has(key) || sitePageRequests.has(key)) return;
  sitePageRequests.add(key);
  fetch(`/api/site-pages?key=${encodeURIComponent(key)}&v=${Date.now()}`, {
    cache: "no-store", signal: AbortSignal.timeout(5000)
  }).then(async response => {
    if (response.status === 404) { sitePageOverrides.set(key, null); return; }
    if (!response.ok) return;
    const result = await response.json();
    const html = upgradeSavedGallery(key, await sanitizePageHtml(result.page?.html));
    const compatible = isCurrentSitePageOverride(key, html);
    sitePageOverrides.set(key, compatible ? html : null);
    if (!compatible) return;
    const currentPath = currentRoute();
    if (key === "site-footer") {
      renderFooter();
      return;
    }
    if ((currentPath || "home") === key) {
      const fields = [...main.querySelectorAll(pageFormFieldSelector)];
      const fieldKey = field => `${field.tagName}:${field.id || field.name || field.type || ""}`;
      const savedValues = fields.map((field, index) => ({
        key: fieldKey(field),
        occurrence: fields.slice(0, index).filter(candidate => fieldKey(candidate) === fieldKey(field)).length,
        value: field.type === "file" ? undefined : field.value,
        messageDraft: field.dataset.messageDraft,
        accountAutofilled: isAccountAutofilled(field),
        accountEdited: accountFieldValues.get(field) === null,
        checked: field.type === "checkbox" || field.type === "radio" ? field.checked : undefined,
        selected: field.tagName === "SELECT" && field.multiple ? [...field.options].map(option => option.selected) : undefined
      }));
      route();
      const nextFields = [...main.querySelectorAll(pageFormFieldSelector)];
      savedValues.forEach(saved => {
        const matches = nextFields.filter(field => fieldKey(field) === saved.key);
        const field = matches[saved.occurrence];
        if (!field) return;
        if (!saved.accountAutofilled && saved.value !== undefined && (field.id !== "bookingTrip" || [...field.options].some(option => option.value === saved.value))) {
          field.value = saved.value;
          if (saved.messageDraft) field.dataset.messageDraft = saved.messageDraft;
          if (saved.accountEdited) accountFieldValues.set(field, null);
          else accountFieldValues.delete(field);
        }
        if (saved.checked !== undefined) field.checked = saved.checked;
        if (saved.selected) saved.selected.forEach((selected, index) => { if (field.options[index]) field.options[index].selected = selected; });
      });
      prefillAccountFields(main);
    }
  }).catch(() => {}).finally(() => sitePageRequests.delete(key));
}

let homeDestinationTimer;
let reviewSliderReady;
let pageMotionObserver;
let lastMotionPage;

function setupPageMotion(path) {
  if (!matchMedia("(prefers-reduced-motion: no-preference)").matches
      || new URLSearchParams(location.search).has("cms-import")) return;

  const page = `${path}${location.search}`;
  if (page !== lastMotionPage) {
    lastMotionPage = page;
    const intro = main.querySelector(".home-hero-intro, .page-hero > .container, .gallery-hero-copy, .support-page-heading")
      || main.querySelector("h1");
    intro?.classList.add("site-motion-intro");
  }

  if (!window.IntersectionObserver || path === "admin" || path === "support-chat") return;
  const sections = main.querySelectorAll(
    ".section-heading, .feature-copy, .region-card, .journey-card, .about-note-card, " +
    ".blog-card, .review-card, .gallery-card, .newsletter-box"
  );
  if (!sections.length) return;

  const initialViewportBottom = window.scrollY + window.innerHeight;
  pageMotionObserver = new IntersectionObserver((entries, observer) => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      // Content already on screen stays steady, including after a saved page refresh.
      const { top } = entry.boundingClientRect;
      if (top < 0 || top + window.scrollY < initialViewportBottom || entry.target.matches(":focus-within")) continue;
      entry.target.style.setProperty("--site-motion-delay", `${Math.min(order++, 3) * 40}ms`);
      entry.target.classList.add("site-motion-reveal");
    }
  }, { rootMargin: "0px 0px 24px" });
  sections.forEach(section => pageMotionObserver.observe(section));
}

function clearPageMotion(event) {
  if (event.animationName !== "site-content-enter") return;
  event.target.classList.remove("site-motion-intro", "site-motion-reveal");
  event.target.style.removeProperty("--site-motion-delay");
}

main.addEventListener("animationend", clearPageMotion);
main.addEventListener("animationcancel", clearPageMotion);

function setupReviewSlider() {
  const slider = main.querySelector(".reviews-swiper");
  if (!slider) return;
  function load() {
    if (!slider.isConnected) return;
    reviewSliderReady ||= new Promise((resolve, reject) => {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css";
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js";
      let pending = 2;
      const onLoad = () => {
        pending -= 1;
        if (pending === 0) resolve();
      };
      const onError = () => {
        stylesheet.remove();
        script.remove();
        reject(new Error("Carousel unavailable"));
      };
      for (const asset of [stylesheet, script]) {
        asset.addEventListener("load", onLoad, { once: true });
        asset.addEventListener("error", onError, { once: true });
      }
      document.head.append(stylesheet, script);
    }).catch(() => { reviewSliderReady = undefined; });
    reviewSliderReady.then(() => {
      if (!slider.isConnected || slider.swiper || !window.Swiper) return;
      new window.Swiper(slider, {
        slidesPerView: 1,
        spaceBetween: 16,
        pagination: { el: slider.querySelector(".swiper-pagination"), clickable: true },
        breakpoints: { 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }
      });
    });
  }
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load, { once: true });
}
function revealSiteSection(root) {
  if (!location.hash || location.hash.startsWith("#/")) return;
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (!target || !root.contains(target) || target.closest("[hidden], [data-feature-off]")) return;
  const answer = target.closest(".accordion-item")?.querySelector(".accordion-collapse");
  if (answer && !answer.classList.contains("show")) window.bootstrap?.Collapse?.getOrCreateInstance(answer, { toggle: false }).show();
  requestAnimationFrame(() => {
    if (target.isConnected) target.scrollIntoView({ block: "start", behavior: "instant" });
  });
}

function route() {
  adminActivityController?.abort();
  pageMotionObserver?.disconnect();
  supportChatController?.abort();
  destinationWeatherController?.abort();
  window.clearInterval(homeDestinationTimer);
  bookingAccessController?.abort();
  gearShopController?.abort();
  bookingMap?.destroy();
  bookingMap = null;
  if (communityPhotosAuthListener) {
    window.removeEventListener("trekking-auth-state", communityPhotosAuthListener);
    communityPhotosAuthListener = null;
  }
  const path = currentRoute();
  storyFilmCleanup?.();
  storyFilmCleanup = null;
  galleryLightboxCleanup?.();
  galleryLightboxCleanup = null;
  tripGuideSearch?.cleanup();
  tripGuideSearch = null;
  blogPaginationCleanup?.();
  blogPaginationCleanup = null;
  if (!pageFeatureOn(path) || (path === "admin" && !adminSection())) {
    main.innerHTML = pageHero("This feature is currently turned off", "Return to the home page to continue browsing.");
    document.title = "Feature unavailable | TREKKING";
    renderFooter();
    hideInactiveFeatures(document);
    return;
  }
  const admin = path === "admin" && main.dataset.staticPage === "admin" ? adminSection() : null;
  const parts = path.split("/");
  const enquiry = path === "journey-enquiry" ? requestedJourneyEnquiry() : null;
  updateMobileAppNavigation(path, enquiry);
  let html = publicPageMarkup(path);
  let title = "TREKKING — Explore More. Experience Life.";
  let description = "Thoughtful journeys and mountain adventures across India.";
  if (path === "trip-results") html = tripSearchResultsPage();
  else if (path === "journey-enquiry") html = journeyEnquiryPage(enquiry);
  else if (path === "trip-detail") {
    const selectedTrip = trips.find(trip => trip.slug === new URLSearchParams(location.search).get("trip"));
    html = selectedTrip ? tripDetail(selectedTrip.slug) : `${pageHero("Trip not found", "This journey is no longer available. Browse our current trips to find another route.")}<section class="page-content"><div class="container">${noResultsMarkup("Browse the current trip collection to find a journey that suits you.")}<div class="text-center mt-3"><a class="btn btn-primary-navy" href="tour-packages.html">Browse all journeys</a></div></div></section>`;
  }
  else if (admin) html = adminPage(admin);
  else if (path === "shop") html = '<div class="gear-shop" data-gear-root><div class="container py-5"><h1>Gear Shop</h1><p role="status">Loading the gear collection…</p></div></div>';
  else if (path === "support-chat") html = `<section class="support-page-section section-soft">
    <div class="container"><div class="content-panel support-page">
      <header class="support-page-heading">
        <a class="support-page-back" href="/contact" aria-label="Back to Contact"><i class="bi bi-arrow-left" aria-hidden="true"></i></a>
        <div><h1 class="h2">Chat with TREKKING</h1><p>Private support</p></div>
      </header>
      ${supportChatAlertMarkup()}
      <div data-support-chat></div>
    </div></div></section>`;
  else if (path === "confirmation" || path === "payment-success" || path === "payment-failed" || path === "payment") html = honestStatusPage(path === "payment" ? "confirmation" : path);
  else if (path === "reset-password") html = passwordResetPage();
  if (!html) html = `<section class="section section-soft"><div class="container text-center py-5"><div class="error-code">404</div><h1 class="h2">Well, this is a scenic detour.</h1><p class="mx-auto error-description">We can't find the page you're looking for. Let's get you back on the trail.</p><a class="btn btn-primary-navy mt-3" href="#/">Take me home</a></div></section>`;
  window.__trekkingPageTemplateHtml = html;
  const savedPageHtml = sitePageOverrides.get(path || "home");
  if (isCurrentSitePageOverride(path || "home", savedPageHtml)) html = savedPageHtml;
  if (path === "blog/article") {
    title = `${articles[0].title} | TREKKING Journal`;
    description = articles[0].excerpt;
  } else if (path) {
    title = `${path.split("/").at(-1).replaceAll("-", " ").replace(/\b\w/g, c => c.toUpperCase())} | TREKKING`;
    const h1 = html.match(/<h1[^>]*>(.*?)<\/h1>/s);
    if (h1) title = `${h1[1].replace(/<[^>]+>/g, "")} | TREKKING`;
    const intro = html.match(/<section class="(?:page-hero|gallery-hero)[^"]*"[^>]*>[\s\S]*?<p>(.*?)<\/p>/);
    if (intro) description = intro[1].replace(/<[^>]+>/g, "").slice(0, 155);
  }
  main.innerHTML = html;
  if (path === "shop" || admin === "orders") {
    gearShopController = new AbortController();
    const { signal } = gearShopController;
    const root = main.querySelector(path === "shop" ? "[data-gear-root]" : "[data-gear-orders]");
    if (path === "shop" && !document.querySelector('link[href="/shop.css"]')) {
      document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="/shop.css">');
    }
    import("./shop.js").then(({ mountGearShop, mountGearOrders }) => {
      if (signal.aborted) return;
      if (path === "shop") {
        mountGearShop(root, signal);
        revealSiteSection(root);
      } else mountGearOrders(root, signal);
    }).catch(() => {
      if (!signal.aborted) root.querySelector("[role=status]").textContent = "The shop could not be loaded. Refresh to try again.";
    });
  }
  if (featureOn("DESTINATION_WEATHER") && (path === "destinations" || parts[0] === "destination") && !new URLSearchParams(location.search).has("cms-import")) {
    destinationWeatherController = new AbortController();
    const { signal } = destinationWeatherController;
    import("./destination-weather.js").then(({ mountDestinationWeather, mountDestinationsWeather }) => {
      if (signal.aborted) return;
      const options = { animations: featureOn("WEATHER_ANIMATIONS") };
      if (path === "destinations") mountDestinationsWeather(main, signal, options);
      else {
        mountDestinationWeather(main, parts[1], signal, options);
        const weather = main.querySelector(".destination-weather");
        if (weather) {
          weather.id = "destination-weather";
          revealSiteSection(weather);
        }
      }
    }).catch(() => {});
  }
  if (path === "contact" && pageFeatureOn("support-chat") && !main.querySelector('a[href="/support-chat"]')) {
    const contactChatLink = '<a class="btn btn-primary-navy my-3" href="/support-chat">Start live chat</a>';
    (main.querySelector(".sidebar-card") || main).insertAdjacentHTML("afterbegin", contactChatLink);
  }
  updateSavedBookingEmail(main, savedPageHtml);
  if (["confirmation", "payment", "payment-success", "payment-failed"].includes(path)) {
    bookingAccessController = new AbortController();
    resolveBookingStatus(path === "payment" ? "confirmation" : path, bookingAccessController.signal);
  }
  if (path === "reset-password") setupPasswordResetForm();
  const detailTripSlug = path.startsWith("trip/") ? parts[1] : path === "trip-detail" ? new URLSearchParams(location.search).get("trip") : "";
  const detailTrip = trips.find(trip => trip.slug === detailTripSlug);
  if (detailTrip) finalizeTripDetail(main, detailTrip);
  if (!path) {
    enhanceHomeHero();
    const destinationTrack = main.querySelector(".home-hero-track");
    const sliderActions = main.querySelector(".home-hero-slider-actions");
    if (featureOn("HOME_HERO_ROTATION") && destinationTrack?.children.length > 1 && sliderActions) {
      const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
      const playback = sliderActions.querySelector(".home-hero-playback");
      const slideDuration = 5000;
      let playing = !motionPreference.matches;
      let elapsed = 0;
      let lastTick = performance.now();
      const updateProgress = () => {
        playback.style.setProperty("--slide-progress", `${elapsed / slideDuration * 100}%`);
      };
      const advance = () => {
        const width = destinationTrack.clientWidth;
        if (!width) return;
        const current = Math.round(destinationTrack.scrollLeft / width);
        const next = (current + 1) % destinationTrack.children.length;
        destinationTrack.scrollTo({
          left: next * width,
          behavior: motionPreference.matches ? "instant" : "smooth"
        });
        elapsed = 0;
        updateProgress();
      };
      const updatePlayback = () => {
        playback.setAttribute("aria-label", playing ? "Pause automatic sliding" : "Start automatic sliding");
        playback.firstElementChild.className = playing ? "bi bi-pause-fill" : "bi bi-play-fill";
      };
      sliderActions.hidden = false;
      updatePlayback();
      sliderActions.querySelector(".home-hero-next").addEventListener("click", advance);
      destinationTrack.addEventListener("pointerdown", () => {
        elapsed = 0;
        updateProgress();
      });
      playback.addEventListener("click", () => {
        playing = !playing;
        updatePlayback();
      });
      homeDestinationTimer = window.setInterval(() => {
        const now = performance.now();
        const delta = now - lastTick;
        lastTick = now;
        if (!playing || document.hidden || destinationTrack.matches(":hover, :focus-within")) return;
        elapsed += Math.min(delta, 100);
        if (elapsed >= slideDuration) advance();
        else updateProgress();
      }, 50);
    }
    const featureImages = main.querySelectorAll(".feature-image > img");
    if (featureImages[0]) featureImages[0].src = photo("photo-1500530855697-b586d89ba3ee", 1000);
    if (featureImages[1]) featureImages[1].src = photo("photo-1470252649378-9c29740c9fa8", 500);
    const firstTripImage = main.querySelector(".journey-card-image img");
    if (firstTripImage) firstTripImage.src = photo("photo-1470071459604-3b5ec3a7fe05", 900);
    const approachSection = main.querySelector(".reviews-swiper")?.closest("section");
    if (approachSection) approachSection.outerHTML = homepageApproachSection();
  }
  if (path === "about") main.insertAdjacentHTML("beforeend", aboutFieldNotesSection());
  if (path === "about") {
    const heroCopy = main.querySelector(".page-hero p");
    if (heroCopy) heroCopy.textContent = "A practical guide to exploring the Himalayas with curiosity, preparation, and respect for the places and people along the way.";
    const featureCopy = main.querySelector(".feature-copy");
    if (featureCopy) {
      const paragraphs = featureCopy.querySelectorAll("p");
      if (paragraphs[0]) paragraphs[0].textContent = "A journey begins with questions: what kind of landscape draws you in, how do you like to travel, and what would make the route feel worthwhile?";
      if (paragraphs[1]) paragraphs[1].textContent = "This site brings together routes, planning prompts, and regional context so you can compare options before asking for current details.";
      const featureImage = featureCopy.previousElementSibling?.querySelector("img");
      if (featureImage) featureImage.alt = "Hikers following a mountain trail";
      const principles = featureCopy.querySelector(".feature-list");
      if (principles) principles.innerHTML = `<div><i class="bi bi-signpost-split"></i> Choose routes thoughtfully</div><div><i class="bi bi-chat-dots"></i> Ask clear questions</div><div><i class="bi bi-tree"></i> Respect local places</div><div><i class="bi bi-list-check"></i> Confirm details in writing</div>`;
    }
    const valuesSection = main.querySelector(".section.section-soft");
    if (valuesSection) {
      const values = [
        ["Learn local context", "Read about local customs and ask how visits are arranged before you arrive."],
        ["Choose your pace", "Compare the walking effort with your experience and leave room for rest."],
        ["Travel with care", "Follow local guidance, respect shared spaces, and reduce waste along the route."]
      ];
      const sectionHeading = valuesSection.querySelector(".section-heading");
      if (sectionHeading?.querySelector(".eyebrow")) sectionHeading.querySelector(".eyebrow").textContent = "A practical approach";
      if (sectionHeading?.querySelector("h2")) sectionHeading.querySelector("h2").textContent = "Small choices shape a journey";
      if (sectionHeading?.querySelector("p")) sectionHeading.querySelector("p").textContent = "Use these principles to make better decisions before and during a visit.";
      valuesSection.querySelectorAll(".content-panel h3").forEach((heading, index) => {
        if (values[index]) heading.textContent = values[index][0];
      });
      valuesSection.querySelectorAll(".content-panel p").forEach((copy, index) => {
        if (values[index]) copy.textContent = values[index][1];
      });
    }
  }
  if (path.startsWith("destination/")) {
    const destination = destinations.find(item => item.slug === parts[1]);
    const featureImages = main.querySelectorAll(".feature-image > img");
    if (destination && featureImages[0]) featureImages[0].src = resolveSiteAsset(destination.aboutImage);
    if (destination && featureImages[1]) featureImages[1].src = resolveSiteAsset(destination.image);
  }
  if (path === "blog") {
    const featuredTitle = main.querySelector(".featured-article h2")?.textContent.trim();
    const duplicateFeature = [...main.querySelectorAll(".article-result")].find(card => card.querySelector("h3")?.textContent.trim() === featuredTitle);
    duplicateFeature?.remove();
  }
  if (path === "blog/article") {
    main.querySelectorAll(".author-card img").forEach(img => img.remove());
    const authors = main.querySelectorAll(".author-card strong");
    if (authors[0]) authors[0].textContent = "TREKKING Journal";
    if (authors[1]) authors[1].textContent = "A note from the editorial desk";
    const authorMeta = main.querySelector(".author-card small");
    if (authorMeta) authorMeta.textContent = articles[0].read;
    const shareUrl = encodeURIComponent(location.href.split("#")[0]);
    const shareLinks = main.querySelectorAll(".share-buttons a");
    if (shareLinks[0]) shareLinks[0].href = `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`;
    if (shareLinks[1]) shareLinks[1].href = `https://twitter.com/intent/tweet?url=${shareUrl}`;
  }
  if (path === "contact") {
    const intro = main.querySelector(".page-hero p");
    if (intro) intro.textContent = featureOn("CONTACT_FORM")
      ? "Send a trip question or planning request. Your message will be saved securely so the team can follow up."
      : "Email the trip team with questions about routes and planning.";
    const contactPanel = main.querySelector(".sidebar-card");
    if (contactPanel) contactPanel.innerHTML = `<h3>Helpful enquiry details</h3><p>Include the destination you have in mind, your preferred travel window, walking experience, and any access or dietary requirements you want to discuss.</p><p class="mb-0"><i class="bi bi-envelope me-2" aria-hidden="true"></i>${bookingEmailLink}</p>`;
  }
  if (path === "faq") {
    const faqIntro = main.querySelector(".page-hero p");
    if (faqIntro) faqIntro.textContent = "Use these planning notes to prepare questions about routes, bookings, payments, and changing mountain conditions.";
    const faqSidebar = main.querySelector(".sidebar-card");
    if (faqSidebar) faqSidebar.innerHTML = `<h3>Need more detail?</h3><p>Send your question through the contact form. The trip team can review your message and follow up.</p><a class="btn btn-primary-navy w-100" href="contact.html">Open contact form</a>`;
  }
  if (path === "booking") {
    const bookingIntro = main.querySelector(".page-hero p");
    if (bookingIntro) bookingIntro.textContent = "Send a booking request for the journey and departure you prefer. Your request is saved for follow-up; it is not confirmed until availability and terms are agreed.";
    const dateSelect = main.querySelector("#bookingDate");
    if (dateSelect) {
      const monthInput = document.createElement("input");
      monthInput.className = "form-control";
      monthInput.type = "month";
      monthInput.id = "bookingDate";
      const today = new Date();
      monthInput.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
      monthInput.setAttribute("aria-label", "Preferred travel month");
      dateSelect.replaceWith(monthInput);
      const dateLabel = main.querySelector('label[for="bookingDate"]');
      if (dateLabel) dateLabel.textContent = "Preferred travel month";
    }
    const note = main.querySelector("#bookingForm .small");
    if (note) note.textContent = "Your booking request will be stored with a reference number. No trip is confirmed until availability and price are agreed.";
    const submit = main.querySelector('#bookingForm button[type="submit"]');
    if (submit) submit.innerHTML = `Send booking request <i class="bi bi-arrow-right ms-2"></i>`;
    setupBookingAccess();
    if (featureOn("BOOKING_MAP")) setupBookingMap();
  }
  if (admin && Object.hasOwn(adminSections, "activity")) setupAdminSiteActivity();
  if (admin === "forms") setupAdminDashboard();
  else if (admin === "photos") setupAdminPhotoReview();
  else if (admin === "accounts") setupAdminAccounts();
  else if (admin === "promotions") {
    const panel = main.querySelector("[data-admin-promotion]");
    import("./site-promotion.js").then(async ({ mountAdminPromotion }) => {
      await window.__trekkingContentReady;
      if (!panel.isConnected) return;
      const hiddenPages = new Set(["site-footer", "reset-password", "payment-success", "payment-failed"]);
      const pages = cmsPages.filter(([key]) => !hiddenPages.has(key) && pageFeatureOn(key)).map(([key, label]) => ({
        label,
        href: routeHref(key === "home" ? "" : key),
        group: key.startsWith("destination/") ? "Destinations and stays" : key.startsWith("trip/") ? "Tours" : key.startsWith("legal/") ? "Policies" : "Website pages"
      }));
      if (pageFeatureOn("support-chat")) pages.push({ label: "Live chat", href: routeHref("support-chat"), group: "Website pages" });
      pages.push({ label: "Gear Shop", href: routeHref("shop"), group: "Website pages" });
      for (const destination of pageFeatureOn("hotels") ? destinations : []) {
        pages.push({ label: `${destination.title} hotels`, href: routeHref(`hotels/${destination.slug}`), group: "Destinations and stays" });
      }
      for (const trip of pageFeatureOn("trip") ? trips : []) {
        const href = new URL(tripDetailHref(trip.slug), location.href);
        const path = href.pathname.replace(/\.html$/, "") + href.search;
        if (!pages.some(page => page.href === path)) pages.push({ label: trip.title, href: path, group: "Tours" });
      }
      mountAdminPromotion(panel, pages, { animations: featureOn("OFFER_ANIMATIONS") });
    }).catch(() => {
      panel.querySelector("[role=status]").textContent = "The banner editor could not be loaded. Refresh to try again.";
    });
  }
  else if (admin === "chat" || path === "support-chat") {
    supportChatController = new AbortController();
    const { signal } = supportChatController;
    const chat = main.querySelector("[data-support-chat]");
    getSupportChat().then(({ setupSupportChat }) => {
      if (!signal.aborted) setupSupportChat(chat, {
        admin: admin === "chat", signal, features: siteFeatures, notifications: supportChatNotifications
      });
    }).catch(() => {
      if (!signal.aborted) chat.textContent = "Live chat could not be loaded. Refresh to try again.";
    });
  }
  else if (admin && !["orders", "activity"].includes(admin)) setupSitePageEditor(admin);
  if (path === "planner") {
    const previewNote = main.querySelector("#plannerForm .alert");
    if (previewNote) previewNote.textContent = "Your trip preferences will be saved securely as an enquiry. Submitting does not confirm a booking.";
  }
  if (path.startsWith("legal/")) {
    main.querySelector(".legal-updated")?.remove();
    const legalContact = main.querySelector("#legal-contact p");
    if (legalContact) legalContact.innerHTML = `For policy questions, email ${bookingEmailLink} or use the <a href="contact.html">contact form</a>.`;
  }
  if (path === "planner") setupPlannerWizard();
  if (path === "gallery") galleryLightboxCleanup = setupGalleryLightbox(main);
  if (path === "community-photos") setupCommunityPhotos(main);
  if (!path && featureOn("HOME_STORY_FILM")) {
    main.insertAdjacentHTML("beforeend", storyFilmTemplate());
    storyFilmCleanup = setupStoryFilm();
  }
  const homepageStats = main.querySelector(".stats-strip");
  if (homepageStats) homepageStats.outerHTML = statsMarkup();
  if (featureOn("HOME_STAT_ANIMATION")) animateStats(main);
  rewritePageLinks(main);
  const detailDestination = parts[0] === "destination" ? destinations.find(item => item.slug === parts[1]) : null;
  updateJourneyEnquiryLinks(main, detailDestination);
  if (parts[0] === "hotels") loadDestinationHotels(parts[1], main);
  if (featureOn("SECTION_NAVIGATION")) setupSectionNavigation(main);
  if (path === "blog") blogPaginationCleanup = setupBlogPagination(main);
  if (path === "faq") main.querySelector(".page-content")?.classList.add("faq-page");
  if (path !== "admin") siteSearchHeadings(main);
  const cookieForm = document.querySelector("#cookiePreferences");
  if (cookieForm) {
    cookieForm.querySelector("#cookieAnalytics").checked = sitePreferences.getItem("trekking-cookie-analytics") === "true";
    cookieForm.querySelector("#cookieMarketing").checked = sitePreferences.getItem("trekking-cookie-marketing") === "true";
  }
  document.title = title;
  document.querySelector('meta[name="description"]').setAttribute("content", description);
  const canonical = new URL(pageFile(path), location.href);
  const gearProductId = path === "shop" ? new URLSearchParams(location.search).get("product") : null;
  if (gearProductId && /^[a-z0-9-]{1,80}$/.test(gearProductId)) canonical.searchParams.set("product", gearProductId);
  if (path === "trip-detail" && detailTrip) canonical.searchParams.set("trip", detailTrip.slug);
  if (enquiry) canonical.searchParams.set(enquiry.kind, enquiry.item.slug);
  const canonicalUrl = canonical.href;
  document.querySelector('link[rel="canonical"]').setAttribute("href", canonicalUrl);
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute("content", canonicalUrl);
  const pageHeroImage = main.querySelector(".page-hero")?.style.getPropertyValue("--page-image") || "";
  const heroImageMatch = pageHeroImage.match(/url\(["']?(.*?)["']?\)/);
  const galleryHeroImage = main.querySelector(".gallery-hero-image")?.getAttribute("src");
  const socialImage = new URL(resolveSiteAsset(galleryHeroImage || heroImageMatch?.[1] || seoImageFor(path, detailTrip)), location.href).href;
  const ogImage = document.querySelector('meta[property="og:image"]');
  if (ogImage) ogImage.setAttribute("content", socialImage);
  const ogImageAlt = document.querySelector('meta[property="og:image:alt"]');
  if (ogImageAlt) ogImageAlt.setAttribute("content", `${title.replace(/\s\|\sTREKKING.*$/, "")} travel photo`);
  const twitterImage = document.querySelector('meta[name="twitter:image"]');
  if (twitterImage) twitterImage.setAttribute("content", socialImage);
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) twitterTitle.setAttribute("content", title);
  const twitterDescription = document.querySelector('meta[name="twitter:description"]');
  if (twitterDescription) twitterDescription.setAttribute("content", description);
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", title);
  const ogType = document.querySelector('meta[property="og:type"]');
  if (ogType) ogType.setAttribute("content", path === "blog/article" ? "article" : "website");
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute("content", description);
  const existingLd = document.querySelector("#article-structured-data");
  if (existingLd) existingLd.remove();
  const existingBreadcrumbLd = document.querySelector("#breadcrumb-structured-data");
  if (existingBreadcrumbLd) existingBreadcrumbLd.remove();
  if (path === "blog/article") addArticleStructuredData();
  applyStoredSiteAssets(document);
  rewritePageLinks(document);
  prefillAccountFields(main);
  renderFooter();
  hideInactiveFeatures(document);
  supportChatNotifications?.render();
  if (["contact", "journey-enquiry", "planner", "booking"].includes(path) && !new URLSearchParams(location.search).has("cms-import")) {
    getMessageDrafts().then(module => {
      if (currentRoute() === path) module?.mountPageMessageDrafts(main);
    });
  }
  setupReviewSlider();
  document.querySelectorAll('[data-back-top]').forEach(link => link.addEventListener("click", event => { event.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  window.scrollTo({ top: 0, behavior: "instant" });
  setupPageMotion(path);
  if (!path && location.hash === "#tripSearch") {
    const searchForm = main.querySelector("#tripSearch");
    const searchParams = new URLSearchParams(location.search);
    ["destination", "season", "style"].forEach(name => {
      const field = searchForm?.elements.namedItem(name);
      if (field && searchParams.has(name)) field.value = searchParams.get(name);
    });
    requestAnimationFrame(() => searchForm?.scrollIntoView({ behavior: "smooth", block: "center" }));
  } else revealSiteSection(main);
  if (path !== "admin") {
    loadSitePageOverride(path);
    loadSitePageOverride("site-footer");
  }
}
function renderFooter() {
  const generatedFooter = footerTemplate();
  window.__trekkingFooterTemplateHtml = generatedFooter;
  const savedFooter = sitePageOverrides.get("site-footer");
  footer.innerHTML = typeof savedFooter === "string" ? savedFooter : generatedFooter;
  updateSavedBookingEmail(footer, savedFooter);
  if (typeof savedFooter !== "string") {
    footer.querySelector(".footer-socials")?.remove();
    const help = [...footer.querySelectorAll(".footer-column")].at(-1);
    if (help) help.innerHTML = `<h3>Plan with confidence</h3><p>Use the contact form to ask about routes, travel style, or trip planning.</p><p><i class="bi bi-envelope" aria-hidden="true"></i>${bookingEmailLink}</p><a href="#/contact">Open the contact form</a><a href="#/faq">Read the trip planning guide</a><button class="auth-open-button" type="button" data-open-auth>Sign in or create an account</button>`;
  }
  const legal = footer.querySelector(".footer-legal");
  if (featureOn("COOKIE_SETTINGS") && legal && !legal.querySelector("[data-open-cookie-settings]")) {
    legal.insertAdjacentHTML("beforeend", `<a href="#cookie-settings" data-open-cookie-settings>Cookie settings</a>`);
  }
  rewritePageLinks(footer);
  hideInactiveFeatures(footer);
  applyStoredSiteAssets(footer);
  prefillAccountFields(footer);
  updateActiveNavigation(currentRoute());
}
function addArticleStructuredData() {
  const script = document.createElement("script");
  script.id = "article-structured-data";
  script.type = "application/ld+json";
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: articles[0].title,
    description: articles[0].excerpt,
    image: new URL(resolveSiteAsset(articles[0].image), location.href).href,
    author: { "@type": "Organization", name: articles[0].author },
    publisher: { "@type": "Organization", name: "TREKKING" },
    mainEntityOfPage: location.href.split("#")[0]
  });
  document.head.append(script);
  const crumb = document.createElement("script");
  crumb.type = "application/ld+json";
  crumb.id = "breadcrumb-structured-data";
  crumb.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: new URL("index.html", location.href).href }, { "@type": "ListItem", position: 2, name: "Journal", item: new URL("blog.html", location.href).href }, { "@type": "ListItem", position: 3, name: articles[0].title, item: location.href.split("#")[0] }] });
  document.head.append(crumb);
}
let decisionAudioContext;
let decisionSoundPending = false;
let decisionSoundUnlockInstalled = false;
function installDecisionSoundUnlock() {
  if (decisionSoundUnlockInstalled) return;
  decisionSoundUnlockInstalled = true;
  const unlock = async () => {
    if (!decisionSoundPending || !decisionAudioContext) return;
    try {
      await decisionAudioContext.resume();
      if (decisionAudioContext.state === "running" && decisionSoundPending) {
        decisionSoundPending = false;
        playDecisionNotificationSound();
      }
    } catch { /* Try again on the next user interaction. */ }
  };
  document.addEventListener("pointerdown", unlock);
  document.addEventListener("keydown", unlock);
}
function playDecisionNotificationSound() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;
  try {
    decisionAudioContext ||= new AudioContextConstructor();
    if (decisionAudioContext.state !== "running") {
      decisionSoundPending = true;
      installDecisionSoundUnlock();
      return;
    }
    const oscillator = decisionAudioContext.createOscillator();
    const volume = decisionAudioContext.createGain();
    const now = decisionAudioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, now);
    oscillator.frequency.setValueAtTime(880, now + 0.12);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    oscillator.connect(volume);
    volume.connect(decisionAudioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.35);
  } catch { /* Keep the in-site notification available when audio is blocked. */ }
}

function decisionStamp(decision) {
  return `${decision.status}:${decision.reviewedAt || ""}`;
}

function showDecisionNotification(decisions, onAcknowledge, onView) {
  let notice = document.querySelector("#siteDecisionNotification");
  if (!notice) {
    notice = document.createElement("section");
    notice.id = "siteDecisionNotification";
    notice.className = "site-decision-notification";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    document.body.append(notice);
  }
  const signature = JSON.stringify(decisions.map(decision => [decision.reference, decisionStamp(decision)]));
  if (notice.dataset.signature === signature) return;
  notice.dataset.signature = signature;
  const header = document.createElement("div");
  header.className = "site-decision-notification-header";
  const title = document.createElement("strong");
  const latest = decisions[0];
  title.textContent = decisions.length === 1
    ? (latest.type === "photo" ? "Photo review update" : "Request update")
    : "New notifications";
  const dismiss = document.createElement("button");
  dismiss.className = "site-decision-notification-close";
  dismiss.type = "button";
  dismiss.setAttribute("aria-label", "Dismiss notification");
  dismiss.textContent = "×";
  dismiss.addEventListener("click", onAcknowledge);
  header.append(title, dismiss);
  const message = document.createElement("p");
  message.textContent = decisions.length === 1
    ? latest.notification
    : `You have ${decisions.length} updates from the TREKKING team.`;
  const view = document.createElement("button");
  view.className = "btn btn-primary-navy btn-sm";
  view.type = "button";
  view.textContent = "View notifications";
  view.addEventListener("click", onView);
  notice.replaceChildren(header, message, view);
  if (featureOn("NOTIFICATION_SOUND")) playDecisionNotificationSound();
}

function showToast(message, variant = "success") {
  const toast = document.querySelector("#siteToast");
  const text = toast?.querySelector(".toast-body span");
  if (!toast || !text || !window.bootstrap?.Toast) return;
  text.textContent = message;
  const icon = toast.querySelector(".toast-body i");
  if (icon) {
    icon.className = variant === "error"
      ? "bi bi-exclamation-circle-fill text-danger me-2"
      : "bi bi-check-circle-fill text-success me-2";
  }
  toast.setAttribute("aria-live", variant === "error" ? "assertive" : "polite");
  bootstrap.Toast.getOrCreateInstance(toast, { delay: 5000 }).show();
}
const accentPalettes = [
  { id: "orange", name: "Mountain orange", brand: "#c84a00", hover: "#a83c00", lightLink: "#a83c00", darkLink: "#ff7a3d" },
  { id: "teal", name: "Alpine teal", brand: "#087667", hover: "#066253", lightLink: "#066253", darkLink: "#36c5aa" },
  { id: "violet", name: "Rhododendron violet", brand: "#6243b8", hover: "#50369d", lightLink: "#50369d", darkLink: "#b7a0ff" },
  { id: "blue", name: "Himalayan blue", brand: "#2459aa", hover: "#1c478d", lightLink: "#1c478d", darkLink: "#83b5ff" },
  { id: "rose", name: "Rhododendron rose", brand: "#b23463", hover: "#942a52", lightLink: "#942a52", darkLink: "#ff8cb5" },
  { id: "forest", name: "Forest green", brand: "#28613e", hover: "#1f4e31", lightLink: "#1f4e31", darkLink: "#82d59a" },
  { id: "berry", name: "Berry red", brand: "#aa3636", hover: "#8e2b2b", lightLink: "#8e2b2b", darkLink: "#ff9292" },
  { id: "cyan", name: "Glacier cyan", brand: "#006b87", hover: "#00566e", lightLink: "#00566e", darkLink: "#63d5f2" },
  { id: "plum", name: "Himalayan plum", brand: "#803d80", hover: "#693269", lightLink: "#693269", darkLink: "#e1a1df" },
  { id: "gold", name: "Sunrise gold", brand: "#875800", hover: "#704900", lightLink: "#704900", darkLink: "#f2c36b" },
  { id: "coral", name: "Coral trail", brand: "#c44246", hover: "#a93438", lightLink: "#a93438", darkLink: "#ff999b" },
  { id: "slate", name: "Mountain slate", brand: "#475569", hover: "#354253", lightLink: "#354253", darkLink: "#b5c7df" }
];
let activeAccentPalette = accentPalettes[0];
const renderAccentPaletteOptions = () => {
  if (!colorThemePopover) return;
  const heading = document.createElement("div");
  heading.className = "theme-palette-heading";
  heading.innerHTML = "<strong>Choose a color</strong><span>Updates the site accent</span>";
  const options = accentPalettes.map(palette => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "theme-palette-option";
    option.dataset.accentPalette = palette.id;
    option.setAttribute("aria-pressed", "false");
    const swatch = document.createElement("span");
    swatch.className = "theme-palette-swatch";
    swatch.style.setProperty("--palette-option-color", palette.brand);
    swatch.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "theme-palette-label";
    label.textContent = palette.name;
    const selected = document.createElement("i");
    selected.className = "bi bi-check2 theme-palette-selected";
    selected.setAttribute("aria-hidden", "true");
    option.append(swatch, label, selected);
    return option;
  });
  colorThemePopover.replaceChildren(heading, ...options);
};
const setColorPalettePopoverOpen = open => {
  colorThemePopover.hidden = !open;
  colorThemeButton.setAttribute("aria-expanded", String(open));
  if (open) {
    const buttonBounds = colorThemeButton.getBoundingClientRect();
    const popoverBounds = colorThemePopover.getBoundingClientRect();
    const popoverHeight = popoverBounds.height;
    const popoverTop = Math.max(8, Math.min(buttonBounds.bottom + 10, window.innerHeight - popoverHeight - 8));
    const popoverLeft = Math.max(12, Math.min(buttonBounds.right - popoverBounds.width, window.innerWidth - popoverBounds.width - 12));
    colorThemePopover.style.setProperty("--theme-popover-top", `${popoverTop}px`);
    colorThemePopover.style.setProperty("--theme-popover-left", `${popoverLeft}px`);
    colorThemePopover.querySelector(`[data-accent-palette="${activeAccentPalette.id}"]`)?.focus();
  } else {
    colorThemePopover.style.removeProperty("--theme-popover-top");
    colorThemePopover.style.removeProperty("--theme-popover-left");
  }
};
renderAccentPaletteOptions();
function applyAccentPalette(id, save = true) {
  activeAccentPalette = accentPalettes.find(palette => palette.id === id) || accentPalettes[0];
  const root = document.documentElement;
  root.style.setProperty("--brand", activeAccentPalette.brand);
  root.style.setProperty("--brand-hover", activeAccentPalette.hover);
  root.style.setProperty("--accent", activeAccentPalette.brand);
  root.style.setProperty("--navy", root.dataset.theme === "dark" ? activeAccentPalette.darkLink : activeAccentPalette.lightLink);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", activeAccentPalette.brand);
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${activeAccentPalette.brand}"/><path d="M8 46 25 24l9 12 6-8 16 18H8Z" fill="#fff"/><path d="m25 24 5 7-5-2-4 5 4-10Zm15 4 3 4-4-1-3 4 4-7Z" fill="#fff"/><path d="M17 49h30v4H17z" fill="#fff"/></svg>`;
  const faviconUrl = `data:image/svg+xml,${encodeURIComponent(faviconSvg)}`;
  document.querySelectorAll('link[rel="icon"][type="image/svg+xml"], link[rel="apple-touch-icon"]').forEach(icon => icon.setAttribute("href", faviconUrl));
  if (save) sitePreferences.setItem("trekking-color-theme", activeAccentPalette.id);
  if (colorThemeButton) {
    colorThemeButton.style.setProperty("--theme-swatch", activeAccentPalette.brand);
    colorThemeButton.setAttribute("aria-label", `Choose a site color. Current color: ${activeAccentPalette.name}`);
    colorThemeButton.title = `Current color: ${activeAccentPalette.name}. Click to choose a color.`;
  }
  colorThemePopover?.querySelectorAll("[data-accent-palette]").forEach(option => {
    option.setAttribute("aria-pressed", String(option.dataset.accentPalette === activeAccentPalette.id));
  });
}
colorThemeButton.addEventListener("click", () => {
  setColorPalettePopoverOpen(colorThemePopover.hidden);
});
colorThemePopover.addEventListener("click", event => {
  const choice = event.target.closest("[data-accent-palette]");
  if (!choice) return;
  applyAccentPalette(choice.dataset.accentPalette);
  setColorPalettePopoverOpen(false);
  colorThemeButton.focus();
});
document.addEventListener("click", event => {
  if (!colorThemePopover.hidden && !event.target.closest(".theme-color-control")) setColorPalettePopoverOpen(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !colorThemePopover.hidden) {
    setColorPalettePopoverOpen(false);
    colorThemeButton.focus();
  }
});
function setupThemeMode() {
  const storageKey = "trekking-theme";
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  const modes = [
    { id: "system", label: "System default", icon: "bi-circle-half" },
    { id: "light", label: "Light", icon: "bi-sun" },
    { id: "dark", label: "Dark", icon: "bi-moon-stars" }
  ];
  const savedMode = sitePreferences.getItem(storageKey);
  let selectedMode = modes.find(mode => mode.id === savedMode) || modes[0];
  const control = document.createElement("div");
  control.className = "theme-mode-control";
  themeButton.before(control);
  control.append(themeButton);
  control.insertAdjacentHTML("beforeend", `<div class="theme-palette-popover theme-mode-popover" id="siteThemeModes" role="group" aria-label="Choose a theme" hidden>
    ${modes.map(mode => `<button class="theme-palette-option" type="button" data-theme-mode="${mode.id}" aria-pressed="false">
      <i class="bi ${mode.icon} theme-mode-icon" aria-hidden="true"></i>
      <span class="theme-palette-label">${mode.label}</span>
      <i class="bi bi-check2 theme-palette-selected" aria-hidden="true"></i>
    </button>`).join("")}
  </div>`);
  const choices = control.querySelector("#siteThemeModes");
  themeButton.setAttribute("aria-controls", choices.id);

  function applyTheme() {
    const root = document.documentElement;
    const dark = selectedMode.id === "system" ? systemTheme.matches : selectedMode.id === "dark";
    root.dataset.theme = dark ? "dark" : "light";
    root.style.setProperty("--navy", dark ? activeAccentPalette.darkLink : activeAccentPalette.lightLink);
    themeButton.innerHTML = `<i class="bi ${selectedMode.icon}" aria-hidden="true"></i>`;
    themeButton.setAttribute("aria-label", `Choose a theme. Current theme: ${selectedMode.label}`);
    themeButton.title = `Theme: ${selectedMode.label}`;
    choices.querySelectorAll("[data-theme-mode]").forEach(option => {
      option.setAttribute("aria-pressed", String(option.dataset.themeMode === selectedMode.id));
    });
  }

  function setOpen(open) {
    choices.hidden = !open;
    themeButton.setAttribute("aria-expanded", String(open));
    choices.style.removeProperty("transform");
    if (open) {
      const bounds = choices.getBoundingClientRect();
      const left = Math.max(8, Math.min(bounds.left, window.innerWidth - bounds.width - 8));
      const top = Math.max(8, Math.min(bounds.top, window.innerHeight - bounds.height - 8));
      choices.style.transform = `translate(${left - bounds.left}px, ${top - bounds.top}px)`;
      choices.querySelector("button")?.focus({ preventScroll: true });
    }
  }

  themeButton.addEventListener("click", () => setOpen(choices.hidden));
  choices.addEventListener("click", event => {
    const option = event.target.closest("[data-theme-mode]");
    if (!option) return;
    selectedMode = modes.find(mode => mode.id === option.dataset.themeMode);
    sitePreferences.setItem(storageKey, selectedMode.id);
    applyTheme();
    setOpen(false);
    themeButton.focus();
  });
  control.addEventListener("focusout", event => {
    if (!control.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener("click", event => {
    if (!choices.hidden && !control.contains(event.target)) setOpen(false);
  });
  control.addEventListener("keydown", event => {
    if (event.key !== "Escape" || choices.hidden) return;
    event.preventDefault();
    setOpen(false);
    themeButton.focus();
  });
  systemTheme.addEventListener("change", () => {
    if (selectedMode.id === "system") applyTheme();
  });
  setOpen(false);
  applyTheme();
}
if (featureOn("ACCENT_COLORS")) applyAccentPalette(sitePreferences.getItem("trekking-color-theme"), false);
if (featureOn("COLOR_MODE")) setupThemeMode();
if (!main.dataset.staticPage) {
  window.addEventListener("hashchange", event => {
    if (location.hash.startsWith("#/") || new URL(event.oldURL).hash.startsWith("#/")) route();
  });
}

function setupSelectPickerDismissal() {
  if (!CSS.supports("appearance", "base-select") || !CSS.supports("selector(select:open)")) return;
  const header = document.querySelector(".site-header");
  let openingPosition;

  const isStyledSelect = element => element instanceof HTMLSelectElement && getComputedStyle(element).appearance === "base-select";
  const isVisible = rect => rect.top >= Math.max(0, header?.getBoundingClientRect().bottom ?? 0) && rect.bottom <= window.innerHeight;

  function dismiss(select) {
    // Returning to the native appearance dismisses the browser's open custom picker.
    select.classList.add("select-picker-dismissing");
    getComputedStyle(select).getPropertyValue("appearance");
    requestAnimationFrame(() => {
      select.classList.remove("select-picker-dismissing");
      requestAnimationFrame(() => {
        if (select.isConnected && document.activeElement === document.body && isVisible(select.getBoundingClientRect())) {
          select.focus({ preventScroll: true });
        }
      });
    });
  }

  function revealField(target) {
    if (isStyledSelect(target) && !target.matches(":open") && !isVisible(target.getBoundingClientRect())) {
      target.scrollIntoView({ block: "center", behavior: "instant" });
    }
  }

  document.addEventListener("focusin", event => {
    revealField(event.target);
    const select = event.target instanceof HTMLOptionElement ? event.target.closest("select:open") : null;
    if (!isStyledSelect(select)) return;
    const rect = select.getBoundingClientRect();
    openingPosition = { select, top: rect.top, left: rect.left };
    if (!isVisible(rect)) dismiss(select);
  });
  document.addEventListener("pointerdown", event => revealField(event.target), { capture: true, passive: true });
  document.addEventListener("keydown", event => {
    if ([" ", "Enter", "ArrowUp", "ArrowDown", "F4"].includes(event.key)) revealField(event.target);
  }, true);

  function dismissOnViewportChange(event) {
    const select = document.querySelector("select:open");
    if (!isStyledSelect(select)) return;
    if (event.type === "scroll") {
      const { target } = event;
      if (target instanceof Element && (target === select || !target.contains(select))) return;
      const { top, left } = select.getBoundingClientRect();
      if (openingPosition?.select === select && openingPosition.top === top && openingPosition.left === left) return;
    }
    dismiss(select);
  }

  document.addEventListener("scroll", dismissOnViewportChange, { capture: true, passive: true });
  window.addEventListener("resize", dismissOnViewportChange, { passive: true });
}
setupSelectPickerDismissal();
route();
setupResponsiveButtonRows();
if (featureOn("OFFER_BANNER") && main.dataset.staticPage !== "admin" && !new URLSearchParams(location.search).has("cms-import")) {
  import("./site-promotion.js").then(({ mountPublicPromotion }) => {
    mountPublicPromotion(document.querySelector(".site-header"), {
      animations: featureOn("OFFER_ANIMATIONS"), copyCoupon: featureOn("OFFER_COUPON_COPY")
    });
  }).catch(() => {});
}
document.querySelector("#mobileNav")?.addEventListener("click", event => {
  if (event.target.closest(".mobile-link, .mobile-submenu a")) {
    window.bootstrap?.Offcanvas.getInstance(event.currentTarget)?.hide();
  }
});
if (featureOn("COOKIE_SETTINGS")) cookieConsentController = setupCookieConsent();
if (featureOn("ACCOUNTS")) authPopupController = setupAuthPopup();
hideInactiveFeatures(document);
window.__trekkingContentReady = loadSiteContent();
document.querySelector(".back-to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
if (featureOn("BACK_TO_TOP")) {
  window.addEventListener("scroll", () => document.querySelector(".back-to-top").classList.toggle("is-visible", window.scrollY > 500));
}
async function postLocalRequest(endpoint, payload, method = "POST") {
  const response = await fetch(endpoint, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, recaptchaToken: activeRecaptchaToken })
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || "The request could not be saved.");
  return result;
}

async function submitJourneyEnquiry(form) {
  if (form.dataset.state || !form.reportValidity()) return;
  const { name, email, phone, date, guests, message, consent } = form.elements;
  const phoneNumber = phone.value.trim();
  const digitCount = phoneNumber.replace(/\D/g, "").length;
  const errors = [
    [name, name.value.trim().length < 2, "Enter your full name."],
    [email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), "Enter a valid email address."],
    [phone, !/^\+?[0-9 ().-]+$/.test(phoneNumber) || digitCount < 7 || digitCount > 15, "Enter a phone number with 7 to 15 digits."],
    [date, !/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(date.value) || date.value < date.min, "Choose this month or a future travel month."],
    [guests, !Number.isSafeInteger(guests.valueAsNumber) || guests.valueAsNumber < 1, "Enter a whole number of at least 1."],
    [message, message.value.trim().length < 5, "Enter an enquiry of at least 5 characters."]
  ];
  const invalid = errors.find(([, failed]) => failed);
  if (invalid) {
    const [field, , error] = invalid;
    field.setCustomValidity(error);
    field.addEventListener("input", () => field.setCustomValidity(""), { once: true });
    form.reportValidity();
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector("[data-enquiry-status]");
  const label = button.innerHTML;
  form.dataset.state = "sending";
  button.disabled = true;
  button.textContent = "Sending…";
  status.hidden = false;
  status.classList.remove("text-danger");
  status.textContent = "Saving your enquiry…";
  try {
    const result = await postLocalRequest("/api/inquiries/journey", {
      [form.dataset.kind]: form.dataset.slug,
      name: name.value.trim(),
      email: email.value.trim(),
      phone: phoneNumber,
      date: date.value,
      guests: guests.valueAsNumber,
      message: message.value.trim(),
      consent: consent.checked
    });
    form.dataset.state = "saved";
    button.textContent = "Enquiry saved";
    status.textContent = `Your enquiry was saved. Reference: ${result.reference}. The trip team can follow up with you.`;
  } catch (error) {
    delete form.dataset.state;
    button.disabled = false;
    button.innerHTML = label;
    status.textContent = error.message || "We couldn’t save your enquiry. Please try again.";
    status.classList.add("text-danger");
  }
}

let razorpayScriptPromise;
async function startRazorpayCheckout(reference) {
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => {
        razorpayScriptPromise = null;
        script.remove();
        reject(new Error("Checkout could not be loaded. Your request is still saved."));
      };
      document.head.append(script);
    });
  }
  await razorpayScriptPromise;
  const order = await postLocalRequest("/api/payments/create-order", { reference });
  const checkout = new Razorpay({
    key: order.key,
    amount: order.amount,
    currency: order.currency,
    name: "TREKKING",
    description: `Booking deposit · ${order.trip}`,
    order_id: order.orderId,
    prefill: { name: order.name, email: order.email },
    notes: { booking_reference: reference },
    theme: { color: getComputedStyle(document.documentElement).getPropertyValue("--brand").trim() || "#fd6003" },
    handler: async payment => {
      try {
        await postLocalRequest("/api/payments/verify", {
          reference,
          orderId: payment.razorpay_order_id,
          paymentId: payment.razorpay_payment_id,
          signature: payment.razorpay_signature
        });
        location.assign(`${routeHref("payment-success")}?ref=${encodeURIComponent(reference)}`);
      } catch (error) {
        showToast(error.message || "Payment verification is pending. Contact the trip team with your booking reference.");
      }
    },
    modal: { ondismiss: () => showToast("Checkout closed. Your booking request is still saved.") }
  });
  checkout.open();
}
document.addEventListener("submit", async event => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  if (form.id === "tripSearch") {
    event.preventDefault();
    const params = new URLSearchParams(new FormData(form));
    const search = params.toString();
    location.href = `trip-results.html${search ? `?${search}` : ""}`;
    return;
  }
  if (form.id === "journeyEnquiryForm") {
    event.preventDefault();
    await submitJourneyEnquiry(form);
    return;
  }
  if (form.id === "plannerForm") {
    event.preventDefault();
    if (Number(form.dataset.currentStep) < 2) {
      form.querySelector("[data-planner-next]").click();
      return;
    }
    if (!form.reportValidity()) return;
    const submitButton = form.querySelector('button[type="submit"]');
    const message = form.querySelector(".alert");
    submitButton.disabled = true;
    try {
      const result = await postLocalRequest("/api/inquiries/planner", {
        name: form.querySelector("#plannerName").value,
        email: form.querySelector("#plannerEmail").value,
        place: form.querySelector("#plannerPlace").value,
        style: form.querySelector("#plannerStyle").value,
        dates: form.querySelector("#plannerDates").value,
        people: form.querySelector("#plannerPeople").value,
        message: form.querySelector("#plannerDream").value
      });
      if (message) { message.className = "alert alert-success border small mb-3"; message.textContent = `Your trip enquiry is saved. Reference: ${result.reference}. The trip team can review your preferences and follow up.`; }
      submitButton.textContent = "Enquiry saved";
      showToast(`Trip enquiry submitted. Reference: ${result.reference}.`);
    } catch (error) {
      if (message) message.textContent = error.message;
      showToast(error.message || "Your trip enquiry could not be submitted.", "error");
      submitButton.disabled = false;
    }
    return;
  }
  if (form.id === "bookingForm") {
    event.preventDefault();
    if (!bookingSessionUser) {
      showToast("Sign in before submitting a booking request.");
      authPopupController?.open(true);
      return;
    }
    if (!form.reportValidity()) return;
    const submitButton = form.querySelector('button[type="submit"]');
    const note = form.querySelector(".small");
    submitButton.disabled = true;
    try {
      const result = await postLocalRequest("/api/bookings", {
        name: form.querySelector("#bookingName").value,
        email: form.querySelector("#bookingEmail").value,
        trip: form.querySelector("#bookingTrip").value,
        date: form.querySelector("#bookingDate").value,
        guests: form.querySelector("#bookingGuests").value,
        message: form.querySelector("#bookingNotes").value
      });
      submitButton.textContent = "Request saved";
      if (note) note.textContent = `Booking request saved. Reference ${result.reference}.`;
      if (featureOn("BOOKING_STATUS")) location.assign(bookingStatusHref(result.reference));
    } catch (error) {
      if (note) note.textContent = error.message;
      showToast(error.message || "Your booking request could not be submitted.", "error");
      submitButton.disabled = false;
    }
    return;
  }
  if (form.id === "cookiePreferences") {
    event.preventDefault();
    sitePreferences.setItem("trekking-cookie-analytics", String(form.querySelector("#cookieAnalytics").checked));
    sitePreferences.setItem("trekking-cookie-marketing", String(form.querySelector("#cookieMarketing").checked));
    sitePreferences.setItem("trekking-cookie-consent", "saved");
    showToast("Your cookie preferences have been saved on this device.");
    return;
  }
  if (form.dataset.message) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (form.querySelector("#contactName")) {
      const submitButton = form.querySelector('button[type="submit"]');
      const note = form.querySelector(".form-hint");
      submitButton.disabled = true;
      try {
        const result = await postLocalRequest("/api/inquiries/contact", {
          name: form.querySelector("#contactName").value,
          email: form.querySelector("#contactEmail").value,
          phone: form.querySelector("#contactPhone").value,
          interest: form.querySelector("#contactInterest").value,
          message: form.querySelector("#contactMessage").value,
          consent: form.querySelector("#privacyAgree, #contactAgree")?.checked === true
        });
        if (note) note.textContent = `Your message is saved for the trip team. Reference: ${result.reference}.`;
        submitButton.textContent = "Message saved";
        showToast(`Message submitted. Reference: ${result.reference}.`);
      } catch (error) {
        if (note) note.textContent = error.message;
        showToast(error.message || "Your message could not be submitted.", "error");
        submitButton.disabled = false;
      }
    } else if (form.classList.contains("newsletter-form")) {
      const submitButton = form.querySelector('button[type="submit"]');
      const emailInput = form.querySelector('input[type="email"]');
      submitButton.disabled = true;
      try {
        await postLocalRequest("/api/newsletter", { email: emailInput.value });
        showToast("Thanks for signing up. Your email has been saved.");
        submitButton.textContent = "You're signed up";
        emailInput.value = "";
      } catch (error) {
        showToast(error.message || "Your signup could not be saved.", "error");
        submitButton.disabled = false;
      }
    } else {
      showToast("This form is not available right now.", "error");
    }
  }
});
function updateDestinationPreview(event) {
  const item = event.target.closest?.(".mega-menu [data-feature-image]");
  if (!item) return;
  const menu = item.closest(".mega-menu");
  const image = menu.querySelector("[data-destination-feature]");
  const title = menu.querySelector("[data-destination-feature-title]");
  const featureLink = menu.querySelector("[data-destination-feature-link]");
  if (image) {
    image.src = item.dataset.featureImage;
    image.alt = `${item.dataset.featureTitle} landscape`;
  }
  if (title) {
    title.replaceChildren(document.createTextNode(item.dataset.featureTitle));
    const icon = document.createElement("i");
    icon.className = "bi bi-arrow-up-right";
    title.append(icon);
  }
  if (featureLink) featureLink.href = item.href;
}
function resetDestinationPreview(menu) {
  if (!menu) return;
  const currentFile = location.pathname.split("/").at(-1);
  const currentDestination = [...menu.querySelectorAll("[data-feature-image]")].find(item =>
    new URL(item.href, location.href).pathname.split("/").at(-1) === currentFile
  ) || menu.querySelector("[data-feature-image].active");
  if (currentDestination) {
    const image = menu.querySelector("[data-destination-feature]");
    const title = menu.querySelector("[data-destination-feature-title]");
    const featureLink = menu.querySelector("[data-destination-feature-link]");
    if (image) {
      image.src = currentDestination.dataset.featureImage;
      image.alt = `${currentDestination.dataset.featureTitle} landscape`;
    }
    if (title) {
      title.replaceChildren(document.createTextNode(currentDestination.dataset.featureTitle));
      const icon = document.createElement("i");
      icon.className = "bi bi-arrow-up-right";
      title.append(icon);
    }
    if (featureLink) featureLink.href = currentDestination.href;
    return;
  }
  const image = menu.querySelector("[data-destination-feature]");
  const title = menu.querySelector("[data-destination-feature-title]");
  const featureLink = menu.querySelector("[data-destination-feature-link]");
  if (image) {
    image.src = image.dataset.defaultImage;
    image.alt = `${title?.dataset.defaultTitle || "Mountain"} landscape`;
  }
  if (title) {
    title.replaceChildren(document.createTextNode(title.dataset.defaultTitle));
    const icon = document.createElement("i");
    icon.className = "bi bi-arrow-up-right";
    title.append(icon);
  }
  if (featureLink) featureLink.href = featureLink.dataset.defaultHref;
}
document.addEventListener("pointerover", updateDestinationPreview);
document.addEventListener("focusin", updateDestinationPreview);
document.addEventListener("pointerout", event => {
  const menu = event.target.closest?.(".mega-menu");
  if (!menu || !event.target.closest("[data-feature-image]")) return;
  if (!event.relatedTarget?.closest?.("[data-feature-image]")) resetDestinationPreview(menu);
});
document.addEventListener("focusout", event => {
  const menu = event.target.closest?.(".mega-menu");
  if (menu && !menu.contains(event.relatedTarget)) resetDestinationPreview(menu);
});
document.addEventListener("click", event => {
  const pageLink = event.target.closest('a[href^="#/"]');
  if (pageLink) {
    event.preventDefault();
    const path = pageLink.getAttribute("href").replace(/^#\/?/, "").split("?")[0].replace(/\/$/, "");
    window.location.href = pageFile(path);
    return;
  }
  const tripFilter = event.target.closest("[data-trip-filter]");
  if (tripFilter) {
    document.querySelectorAll("[data-trip-filter]").forEach(button => {
      button.classList.toggle("active", button === tripFilter);
      button.setAttribute("aria-pressed", String(button === tripFilter));
    });
    const grid = document.querySelector("#tripGrid");
    if (!grid) return;
    const cards = [...grid.querySelectorAll("[data-level]")];
    cards.forEach(card => card.classList.toggle("d-none", tripFilter.dataset.tripFilter !== "all" && card.dataset.level !== tripFilter.dataset.tripFilter));
    const emptyState = grid.parentElement.querySelector(".no-results-message");
    if (emptyState) emptyState.hidden = cards.some(card => !card.classList.contains("d-none"));
  }
  const articleFilter = event.target.closest("[data-article-filter], [data-category-jump]");
  if (articleFilter) {
    if (event.target.closest("[data-category-jump]")) event.preventDefault();
    const category = articleFilter.dataset.articleFilter || articleFilter.dataset.categoryJump;
    document.querySelectorAll("[data-article-filter]").forEach(b => b.classList.toggle("active", b.dataset.articleFilter === category));
    document.querySelectorAll(".article-result").forEach(card => card.classList.toggle("d-none", category !== "all" && card.dataset.category !== category));
  }
});
document.addEventListener("input", event => {
  if (event.target.id === "articleSearch") {
    const query = event.target.value.toLowerCase().trim();
    document.querySelectorAll(".article-result").forEach(card => card.classList.toggle("d-none", !card.dataset.search.includes(query)));
  }
});
document.addEventListener("change", event => {
  if (event.target.id === "tripSort") {
    const grid = document.querySelector("#tripGrid");
    if (!grid) return;
    [...grid.children].sort((a, b) => event.target.value === "name" ? a.dataset.title.localeCompare(b.dataset.title) : trips.findIndex(trip => a.textContent.includes(trip.title)) - trips.findIndex(trip => b.textContent.includes(trip.title))).forEach(card => grid.append(card));
  }
});

function initializeAiChat() {
  if (document.querySelector("#aiChatWidget")) return;
  const defaultGreeting = "Where would you like to go? I can help you compare Himalayan trips, plan a route, or work out what to pack.";
  document.body.classList.add("has-ai-chat");
  document.body.insertAdjacentHTML("beforeend", `
    <div class="ai-chat-widget" id="aiChatWidget">
      <section class="ai-chat-panel" id="aiChatPanel" role="dialog" aria-labelledby="aiChatTitle" aria-modal="false" hidden>
        <header class="ai-chat-header">
          <span class="ai-chat-avatar"><i class="bi bi-stars" aria-hidden="true"></i></span>
          <div><strong id="aiChatTitle">AI trip guide</strong><small>TREKKING</small></div>
          <button class="ai-chat-close" type="button" data-ai-chat-close aria-label="Close assistant"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
        </header>
        <div class="ai-chat-messages" data-ai-chat-messages role="log" aria-live="polite" aria-relevant="additions text">
          <div class="ai-chat-message ai-chat-reply" data-ai-chat-greeting>${defaultGreeting}</div>
        </div>
        <div class="ai-chat-suggestion-area" data-ai-chat-suggestions><div class="ai-chat-suggestions">${tripGuidePromptButtons()}</div></div>
        <form class="ai-chat-form" data-ai-chat-form>
          <label class="visually-hidden" for="aiChatInput">Your question</label>
          <textarea id="aiChatInput" name="message" rows="1" maxlength="2000" placeholder="Ask about a trip…" required></textarea>
          <button type="submit" aria-label="Send message"><i class="bi bi-send" aria-hidden="true"></i></button>
        </form>
        <p class="ai-chat-status" data-ai-chat-status aria-live="polite"></p>
      </section>
      <button class="ai-chat-toggle" type="button" aria-expanded="false" aria-controls="aiChatPanel" aria-label="Open AI assistant"><i class="bi bi-stars" aria-hidden="true"></i><span>Ask AI</span></button>
    </div>`);

  const widget = document.querySelector("#aiChatWidget");
  const panel = widget.querySelector("#aiChatPanel");
  const toggle = widget.querySelector(".ai-chat-toggle");
  const close = widget.querySelector("[data-ai-chat-close]");
  const form = widget.querySelector("[data-ai-chat-form]");
  const input = widget.querySelector("#aiChatInput");
  let questionDraft;
  getMessageDrafts().then(module => {
    if (!module || !input.isConnected) return;
    questionDraft = module.mountMessageDraft(input, "question", { anchor: form, fill: false });
    if (!panel.hidden && form.dataset.sending !== "true") questionDraft.fill();
  });
  const messagesEl = widget.querySelector("[data-ai-chat-messages]");
  const greeting = widget.querySelector("[data-ai-chat-greeting]");
  const status = widget.querySelector("[data-ai-chat-status]");
  const history = [];
  const viewport = window.visualViewport;
  let returnFocus = toggle;
  let pendingSiteSearch = null;

  function fitChatToViewport() {
    const { clientWidth, clientHeight } = document.documentElement;
    const width = viewport?.width ?? clientWidth;
    const height = viewport?.height ?? clientHeight;
    const right = Math.max(0, clientWidth - width - (viewport?.offsetLeft ?? 0));
    const bottom = Math.max(0, clientHeight - height - (viewport?.offsetTop ?? 0));
    widget.style.setProperty("--ai-chat-viewport-width", `${width}px`);
    widget.style.setProperty("--ai-chat-viewport-height", `${height}px`);
    widget.style.setProperty("--ai-chat-viewport-right", `${right}px`);
    widget.style.setProperty("--ai-chat-viewport-bottom", `${bottom}px`);
    const compact = height < 440;
    const launcherFocused = document.activeElement === toggle;
    widget.classList.toggle("is-compact", compact);
    if (compact && !panel.hidden && launcherFocused) close.focus({ preventScroll: true });
  }

  window.addEventListener("resize", fitChatToViewport);
  viewport?.addEventListener("resize", fitChatToViewport);
  viewport?.addEventListener("scroll", fitChatToViewport);
  fitChatToViewport();

  window.addEventListener("trekking-auth-state", event => {
    const firstName = event.detail?.user?.name?.trim().split(/\s+/)[0];
    greeting.textContent = firstName
      ? `Hi, ${firstName}! ${defaultGreeting}`
      : defaultGreeting;
  });

  function setOpen(isOpen, trigger = toggle) {
    if (isOpen && panel.hidden) returnFocus = trigger;
    widget.classList.toggle("is-open", isOpen);
    panel.hidden = !isOpen;
    toggle.setAttribute("aria-expanded", String(isOpen));
    document.querySelectorAll("[data-open-trip-guide]").forEach(button => button.setAttribute("aria-expanded", String(isOpen)));
    toggle.setAttribute("aria-label", isOpen ? "Close AI assistant" : "Open AI assistant");
    document.body.classList.toggle("ai-chat-open", isOpen);
    if (isOpen) {
      panel.scrollTop = 0;
      if (form.dataset.sending !== "true") questionDraft?.fill();
      const focusTarget = mobileAppMedia.matches || panel.scrollHeight > panel.clientHeight ? close : input;
      focusTarget.focus({ preventScroll: true });
    } else {
      const fallback = mobileAppMedia.matches ? document.querySelector(".app-tab[data-open-trip-guide]") : toggle;
      const focusTarget = returnFocus.isConnected && returnFocus.getClientRects().length ? returnFocus : fallback;
      focusTarget.focus({ preventScroll: true });
    }
  }
  function addMessage(role, text, extraClass = "") {
    const bubble = document.createElement("div");
    bubble.className = `ai-chat-message ${role === "user" ? "ai-chat-question" : "ai-chat-reply"} ${extraClass}`.trim();
    bubble.textContent = text;
    messagesEl.append(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function addSearchResults(matches) {
    if (!matches.length) return;
    const bubble = document.createElement("div");
    bubble.className = "ai-chat-message ai-chat-reply ai-chat-search-results";
    const label = document.createElement("strong");
    label.textContent = "Related site results";
    const list = document.createElement("ul");
    matches.forEach(({ title, href, parent, type }) => {
      const link = document.createElement("a");
      link.textContent = title;
      link.href = href;
      const item = document.createElement("li");
      item.append(link);
      if (type === "Section" && parent) item.append(` · ${parent}`);
      list.append(item);
    });
    bubble.append(label, list);
    messagesEl.append(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  async function ask(question, siteSearch) {
    const text = question.trim();
    if (!text || form.dataset.sending === "true") return;
    history.push({ role: "user", content: text });
    addMessage("user", text);
    widget.querySelector("[data-ai-chat-suggestions]").hidden = true;
    input.value = "";
    questionDraft?.updateLabel();
    input.style.height = "auto";
    form.dataset.sending = "true";
    form.querySelector("button[type=submit]").disabled = true;
    status.textContent = siteSearch ? "Checking the site…" : "Thinking…";
    if (siteSearch) addSearchResults(siteSearch.matches);
    try {
      const payload = { messages: history, recaptchaToken: activeRecaptchaToken };
      if (siteSearch) {
        payload.siteSearch = {
          catalog: siteSearch.catalog,
          matches: siteSearch.matches.map(({ title, type, excerpt, parent }) => ({ title, type, excerpt, parent }))
        };
      }
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      let result;
      try { result = await response.json(); } catch { throw new Error("The AI assistant could not reach its chat service. Please try again shortly."); }
      if (!response.ok) throw new Error(result.error || "The assistant is unavailable right now.");
      history.push({ role: "assistant", content: result.answer });
      addMessage("assistant", result.answer);
      status.textContent = "";
    } catch (error) {
      history.pop();
      const errorMessage = siteSearch ? "AI search is temporarily unavailable. You can still use the site search suggestions." : error.message || "I couldn’t reach the assistant. Please try again.";
      addMessage("assistant", errorMessage, "ai-chat-error");
    } finally {
      form.dataset.sending = "false";
      form.querySelector("button[type=submit]").disabled = false;
      status.textContent = "";
      if (!panel.hidden) input.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener("click", () => setOpen(panel.hidden));
  close.addEventListener("click", () => setOpen(false));
  form.addEventListener("submit", event => {
    event.preventDefault();
    const siteSearch = pendingSiteSearch;
    pendingSiteSearch = null;
    ask(input.value, siteSearch);
  });
  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight}px`;
  });
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
    if (event.key === "Escape") setOpen(false);
  });
  function submitQuestion(question, siteSearch = null) {
    if (form.dataset.sending === "true") return false;
    input.value = question;
    pendingSiteSearch = siteSearch;
    form.requestSubmit();
    return true;
  }
  document.addEventListener("click", event => {
    const trigger = event.target.closest("[data-open-trip-guide], [data-ai-prompt]");
    if (!trigger) return;
    const question = trigger.dataset.aiPrompt;
    if (question) {
      if (panel.hidden) setOpen(true, trigger);
      submitQuestion(question, trigger.closest(".trip-guide-prompts") ? tripGuideSearch?.context(question) : null);
    } else setOpen(panel.hidden, trigger);
  });
  document.addEventListener("submit", event => {
    if (!event.target.matches("[data-trip-guide-form]")) return;
    event.preventDefault();
    const source = event.target.elements.message;
    if (!source.value.trim()) return;
    setOpen(true, source);
    submitQuestion(source.value, tripGuideSearch?.context(source.value));
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false);
  });
}
if (featureOn("AI_TRIP_GUIDE")) initializeAiChat();

function getSupportChat() {
  supportChatModule ||= import("./support-chat.js").then(chat => {
    supportChatNotifications = chat.setupSupportNotifications({
      features: siteFeatures, render: renderSupportNotifications, initialUser: supportChatUser
    });
    return chat;
  }).catch(error => {
    supportChatModule = undefined;
    throw error;
  });
  return supportChatModule;
}

function supportChatBadgeMarkup() {
  return '<span class="support-unread-badge" data-support-unread-badge aria-hidden="true" hidden></span>';
}

function supportChatAlertMarkup() {
  return `<div class="support-unread-notice" data-support-unread-notice hidden>
    <span data-support-unread-status role="status"></span>
    <button type="button" class="btn btn-outline-navy btn-sm" data-support-enable-sound hidden>Enable chat sound</button>
  </div>`;
}

function renderSupportNotifications({ adminInbox, unread, soundBlocked }) {
  const page = currentRoute();
  const inChat = page === "support-chat" || (page === "admin" && adminSection() === "chat");
  const unreadLabel = `${unread} unread message${unread === 1 ? "" : "s"}`;
  const launcher = document.querySelector(".support-launcher");
  if (launcher) {
    launcher.hidden = inChat || (!unread && (page === "admin" || !featureOn("SUPPORT_CHAT_LAUNCHER")));
    const link = launcher.querySelector("a.support-launcher-link");
    link.href = adminInbox ? adminHref("chat") : routeHref("support-chat");
    link.querySelector("[data-support-launcher-label]").textContent = adminInbox ? "Live chat" : "Support chat";
    launcher.classList.toggle("is-admin", Boolean(adminInbox));
    launcher.querySelector("[data-support-enable-sound]").hidden = !unread || !soundBlocked;
  }
  for (const badge of document.querySelectorAll("[data-support-unread-badge]")) {
    badge.hidden = !unread;
    badge.textContent = unread > 99 ? "99+" : unread || "";
    const link = badge.closest("a");
    const label = link.querySelector("[data-support-launcher-label]")?.textContent || "Live chat";
    if (unread) link.setAttribute("aria-label", `${label}, ${unreadLabel}`);
    else link.removeAttribute("aria-label");
  }
  for (const notice of main.querySelectorAll("[data-support-unread-notice]")) {
    notice.hidden = !unread;
    const message = notice.querySelector("[data-support-unread-status]");
    const text = unread ? unreadLabel : "";
    if (message.textContent !== text) message.textContent = text;
    notice.querySelector("[data-support-enable-sound]").hidden = !soundBlocked;
  }
}

function initializeSupportLauncher() {
  const seenKey = "trekking-support-chat-intro-seen";
  const remember = () => {
    sitePreferences.setItem(seenKey, "true");
  };
  const page = currentRoute();
  if (page === "support-chat") remember();

  const seen = sitePreferences.getItem(seenKey) === "true";
  document.body.insertAdjacentHTML("beforeend", `<aside class="support-launcher" aria-label="Live chat" hidden>
    <div class="support-launcher-hint"${seen || page === "admin" || !featureOn("SUPPORT_CHAT_LAUNCHER") ? " hidden" : ""}>
      <p>Need help? Chat with the TREKKING team.</p>
      <button type="button" aria-label="Dismiss support chat hint" data-dismiss-support-hint><i class="bi bi-x-lg" aria-hidden="true"></i></button>
    </div>
    <button type="button" class="support-launcher-link" data-support-enable-sound hidden>Enable chat sound</button>
    <a class="support-launcher-link" href="/support-chat"><i class="bi bi-chat-dots" aria-hidden="true"></i><span data-support-launcher-label>Support chat</span>${supportChatBadgeMarkup()}</a>
  </aside>`);
  const launcher = document.querySelector(".support-launcher");
  const hint = launcher.querySelector(".support-launcher-hint");
  const link = launcher.querySelector("a.support-launcher-link");
  const dismissHint = () => {
    hint.hidden = true;
    remember();
  };
  launcher.querySelector("[data-dismiss-support-hint]").addEventListener("click", () => {
    dismissHint();
    link.focus({ preventScroll: true });
  });
  link.addEventListener("click", dismissHint);
  renderSupportNotifications({ unread: 0 });
}

if (pageFeatureOn("support-chat")) {
  initializeSupportLauncher();
  if (supportChatUser) getSupportChat().catch(() => {});
  window.addEventListener("trekking-auth-state", event => {
    if (event.detail?.user) getSupportChat().catch(() => {});
  });
}
