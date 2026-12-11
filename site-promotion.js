import { offerTheme, offerThemes } from "./offer-themes.js";
import { mountMessageDraft } from "./message-drafts.js";

const kinds = { offer: "Special offer", coupon: "Coupon", announcement: "Announcement" };
const adminEndpoint = "/api/admin/site-promotion";
const indiaOffset = 330 * 60_000;

async function readPromotion(endpoint, options) {
  const response = await fetch(endpoint, { cache: "no-store", ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "The site banner is temporarily unavailable.");
  return result.promotion ?? null;
}

function addOfferAnimation(banner, promotion) {
  const theme = offerTheme(promotion);
  const effect = offerThemes[theme];
  if (!effect.icon) return;
  banner.dataset.offerTheme = theme;
  const symbol = document.createElement("span");
  symbol.textContent = effect.icon;
  banner.querySelector(".offer-banner-icon").replaceChildren(symbol);

  const decoration = document.createElement("div");
  decoration.className = "offer-banner-decoration";
  decoration.setAttribute("aria-hidden", "true");
  [3, 7, 11, 16, 83, 88, 93, 97].forEach((position, index) => {
    const particle = document.createElement("span");
    particle.textContent = effect.particles[index % effect.particles.length];
    particle.style.setProperty("--offer-particle-x", `${position}%`);
    particle.style.setProperty("--offer-particle-delay", `${index % 4 * 160}ms`);
    decoration.append(particle);
  });
  banner.prepend(decoration);
}

export function mountPublicPromotion(header, { animations = true, copyCoupon = true } = {}) {
  if (!header) return;
  let banner;
  let timer;
  let copyTimer;
  let messageObserver;
  let lastPromotion;
  let loading = false;

  function clearBanner() {
    window.clearInterval(timer);
    window.clearTimeout(copyTimer);
    messageObserver?.disconnect();
    banner?.remove();
    banner = null;
  }

  function renderBanner(promotion) {
    clearBanner();
    if (!promotion) return;
    banner = document.createElement("aside");
    banner.className = "offer-banner";
    banner.setAttribute("aria-label", kinds[promotion.kind]);
    banner.innerHTML = `<div class="container offer-banner-inner">
      <div class="offer-banner-copy">
        <span class="offer-banner-icon" aria-hidden="true"><i class="bi bi-megaphone"></i></span>
        <div class="offer-banner-text">
          <strong></strong>
          <p data-banner-message hidden><span class="offer-message-track"><span></span><span aria-hidden="true"></span></span></p>
        </div>
      </div>
      <div class="offer-banner-actions" hidden>
        <div class="offer-coupon" hidden><code></code><button type="button"><i class="bi bi-copy" aria-hidden="true"></i><span>Copy</span></button></div>
        <a class="offer-banner-link" hidden><span></span><i class="bi bi-arrow-right" aria-hidden="true"></i></a>
        <span class="visually-hidden" role="status" data-copy-status></span>
      </div>
      <div class="offer-countdown" hidden><span class="offer-countdown-label">Ends in</span>
        <span class="offer-countdown-unit"><b>00</b><small>days</small></span>
        <span class="offer-countdown-unit"><b>00</b><small>hrs</small></span>
        <span class="offer-countdown-unit"><b>00</b><small>min</small></span>
        <span class="offer-countdown-unit"><b>00</b><small>sec</small></span>
      </div>
    </div>`;
    banner.querySelector("strong").textContent = promotion.title;
    const message = banner.querySelector("[data-banner-message]");
    const [messageText, messageRepeat] = message.querySelector(".offer-message-track").children;
    messageText.textContent = promotion.message;
    messageRepeat.textContent = promotion.message;
    message.hidden = !promotion.message;
    if (promotion.message?.trim() === promotion.title?.trim()) message.setAttribute("data-duplicate-message", "");
    if (animations) addOfferAnimation(banner, promotion);

    const actions = banner.querySelector(".offer-banner-actions");
    actions.hidden = !promotion.code && !promotion.href;
    const link = actions.querySelector("a");
    if (promotion.href) {
      link.href = promotion.href;
      link.querySelector("span").textContent = promotion.linkLabel;
      link.hidden = false;
    }
    if (promotion.code) {
      const coupon = actions.querySelector(".offer-coupon");
      const code = coupon.querySelector("code");
      const button = coupon.querySelector("button");
      const icon = button.querySelector("i");
      const label = button.querySelector("span");
      const feedback = actions.querySelector("[data-copy-status]");
      code.textContent = promotion.code;
      coupon.hidden = false;
      button.hidden = !copyCoupon;
      button.setAttribute("aria-label", `Copy coupon code ${promotion.code}`);
      button.addEventListener("click", async () => {
        window.clearTimeout(copyTimer);
        try {
          await navigator.clipboard.writeText(promotion.code);
          label.textContent = "Copied";
          icon.className = "bi bi-check2";
          coupon.classList.add("is-copied");
          feedback.textContent = "Coupon code copied.";
        } catch {
          const range = document.createRange();
          range.selectNodeContents(code);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          label.textContent = "Selected";
          feedback.textContent = "Coupon code selected. Use your device’s copy command.";
        }
        copyTimer = window.setTimeout(() => {
          label.textContent = "Copy";
          icon.className = "bi bi-copy";
          coupon.classList.remove("is-copied");
          feedback.textContent = "";
        }, 2500);
      });
    }

    header.after(banner);
    if (promotion.expiresAt) {
      const countdown = banner.querySelector(".offer-countdown");
      const numbers = countdown.querySelectorAll("b");
      const deadline = Date.parse(promotion.expiresAt);
      const update = () => {
        const remaining = Math.ceil((deadline - Date.now()) / 1000);
        if (remaining <= 0) {
          clearBanner();
          return;
        }
        const units = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
        units.forEach((value, index) => { numbers[index].textContent = String(value).padStart(2, "0"); });
      };
      countdown.hidden = false;
      update();
      if (banner) timer = window.setInterval(update, 1000);
    }
    if (banner && !message.hidden) {
      messageObserver = new ResizeObserver(() => {
        const availableWidth = message.getBoundingClientRect().width;
        const textWidth = messageText.getBoundingClientRect().width;
        const overflows = availableWidth > 0 && textWidth > availableWidth + 1;
        message.classList.toggle("is-overflowing", overflows);
        if (overflows) message.style.setProperty("--offer-message-duration", `${textWidth / 42}s`);
      });
      messageObserver.observe(message);
      messageObserver.observe(messageText);
    }
  }

  async function refresh() {
    if (loading || document.hidden) return;
    loading = true;
    try {
      const promotion = await readPromotion("/api/site-promotion");
      const signature = JSON.stringify(promotion);
      if (signature !== lastPromotion) {
        lastPromotion = signature;
        renderBanner(promotion);
      }
    } catch { /* Keep an existing banner until it expires if the connection is interrupted. */ }
    finally { loading = false; }
  }

  document.addEventListener("visibilitychange", refresh);
  refresh();
}

export function mountAdminPromotion(panel, pages, { animations = true } = {}) {
  if (!panel?.isConnected) return;
  panel.innerHTML = `
    <p class="admin-status mb-2" role="status" data-promotion-status>Loading banner…</p>
    <button class="btn btn-outline-navy" type="button" data-promotion-retry hidden>Try again</button>
    <form class="admin-promotion-form" hidden>
      <fieldset disabled>
        <div class="admin-promotion-fields admin-promotion-card">
          <label><span class="form-label">Banner type</span><select class="form-select" name="kind">
            <option value="offer">Special offer</option><option value="coupon">Coupon</option><option value="announcement">Announcement</option>
          </select></label>
          <label><span class="form-label">Title</span><input class="form-control" name="title" maxlength="70" required></label>
          <label class="admin-promotion-message"><span class="form-label">Message</span><textarea class="form-control" name="message" rows="3" maxlength="240"${animations ? ' aria-describedby="offer-theme-help"' : ""}></textarea>
            ${animations ? '<small id="offer-theme-help" class="form-text">The title and message set the animation for the visitor banner.</small>' : ""}
          </label>
          <label><span class="form-label">Coupon code</span><input class="form-control" name="code" maxlength="32" pattern="[A-Za-z0-9_\\-]+" spellcheck="false" autocomplete="off"></label>
          <label><span class="form-label">End date and time (IST)</span><input class="form-control" name="expiresAt" type="datetime-local"></label>
        </div>
        <div class="admin-promotion-fields admin-promotion-card">
          <h2 class="h6 admin-promotion-message mb-0">Banner button</h2>
          <label><span class="form-label">Button link</span><select class="form-select" name="href">
            <button type="button"><selectedcontent></selectedcontent></button>
            <option value="">No link button</option>
          </select></label>
          <label><span class="form-label">Button text</span><input class="form-control" name="linkLabel" maxlength="32" placeholder="Uses the selected page name"></label>
          <details class="admin-promotion-saved-link" hidden><summary>View saved URL</summary><code></code></details>
        </div>
        <div class="admin-promotion-actions">
          <button class="btn btn-primary-navy" type="submit">Publish banner</button>
          <button class="btn btn-outline-navy" type="button" data-promotion-unpublish hidden>Unpublish</button>
        </div>
      </fieldset>
    </form>`;
  const status = panel.querySelector("[data-promotion-status]");
  const retry = panel.querySelector("[data-promotion-retry]");
  const form = panel.querySelector("form");
  const fields = form.elements;
  const messageField = fields.namedItem("message");
  const messageDraft = mountMessageDraft(messageField, "promotion", {
    anchor: messageField.closest("label"), fill: false
  });
  const fieldset = form.querySelector("fieldset");
  const publish = form.querySelector('[type="submit"]');
  const unpublish = form.querySelector("[data-promotion-unpublish]");
  const linkSelect = fields.namedItem("href");
  const linkLabel = fields.namedItem("linkLabel");
  const savedLinkDetails = form.querySelector(".admin-promotion-saved-link");
  for (const group of ["Website pages", "Destinations and stays", "Tours", "Policies"]) {
    const options = document.createElement("optgroup");
    options.label = group;
    for (const page of pages.filter(page => page.group === group)) options.append(new Option(page.label, page.href));
    if (options.childElementCount) linkSelect.append(options);
  }

  function syncLinkLabel() {
    linkLabel.disabled = !linkSelect.value;
    const saved = linkSelect.selectedOptions[0]?.hasAttribute("data-saved-link");
    savedLinkDetails.hidden = !saved;
    if (!saved) savedLinkDetails.open = false;
  }

  function selectSavedLink(href) {
    if (!href) return;
    const url = new URL(href, location.href);
    const path = url.pathname.replace(/\/index\.html$/i, "/").replace(/\.html$/i, "") + url.search + url.hash;
    const known = url.origin === location.origin && pages.some(page => page.href === path);
    if (!known) {
      const label = url.origin === location.origin ? "Saved site link" : `Saved link · ${url.hostname}`;
      const option = new Option(label, href);
      option.setAttribute("data-saved-link", "");
      linkSelect.add(option);
      savedLinkDetails.querySelector("code").textContent = href;
    }
    linkSelect.value = known ? path : href;
  }

  function showStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle("text-danger", error);
  }

  function updateCodeRequirement() {
    fields.namedItem("code").required = fields.namedItem("kind").value === "coupon";
  }

  function showPublication(promotion) {
    const published = Boolean(promotion?.published);
    const expired = promotion?.expiresAt && Date.parse(promotion.expiresAt) <= Date.now();
    unpublish.hidden = !published || expired;
    publish.textContent = published && !expired ? "Update banner" : "Publish banner";
    if (!published || expired) {
      showStatus(expired && published ? "This banner has expired." : "No banner is currently published.");
      return;
    }
    const theme = offerTheme(promotion);
    const animation = !animations || theme === "none" ? "" : ` ${offerThemes[theme].label} animation is active.`;
    showStatus(`Banner is live on the website.${animation}`);
  }

  async function load() {
    retry.hidden = true;
    showStatus("Loading banner…");
    try {
      const promotion = await readPromotion(adminEndpoint);
      if (promotion) {
        for (const name of ["kind", "title", "message", "code", "linkLabel"]) fields.namedItem(name).value = promotion[name];
        selectSavedLink(promotion.href);
        if (promotion.expiresAt) fields.namedItem("expiresAt").value = new Date(Date.parse(promotion.expiresAt) + indiaOffset).toISOString().slice(0, 16);
      }
      updateCodeRequirement();
      syncLinkLabel();
      showPublication(promotion);
      form.hidden = false;
      fieldset.disabled = false;
      messageDraft.fill();
    } catch (error) {
      showStatus(error.message, true);
      retry.hidden = false;
    }
  }

  fields.namedItem("kind").addEventListener("change", updateCodeRequirement);
  linkSelect.addEventListener("change", syncLinkLabel);
  retry.addEventListener("click", load);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (values.href && !values.linkLabel?.trim()) {
      values.linkLabel = linkSelect.selectedOptions[0].textContent.slice(0, 32);
    }
    fieldset.disabled = true;
    showStatus("Publishing banner…");
    try {
      if (values.expiresAt) values.expiresAt = new Date(`${values.expiresAt}:00+05:30`).toISOString();
      const promotion = await readPromotion(adminEndpoint, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values)
      });
      showPublication(promotion);
    } catch (error) {
      showStatus(error.message, true);
    } finally {
      fieldset.disabled = false;
    }
  });

  unpublish.addEventListener("click", async () => {
    fieldset.disabled = true;
    showStatus("Unpublishing banner…");
    try {
      await readPromotion(adminEndpoint, { method: "PATCH" });
      showPublication(null);
    } catch (error) {
      showStatus(error.message, true);
    } finally {
      fieldset.disabled = false;
      (unpublish.hidden ? publish : unpublish).focus();
    }
  });

  load();
}
