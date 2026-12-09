const kinds = { offer: "Special offer", coupon: "Coupon", announcement: "Announcement" };
const adminEndpoint = "/api/admin/site-promotion";
const indiaOffset = 330 * 60_000;

async function readPromotion(endpoint, options) {
  const response = await fetch(endpoint, { cache: "no-store", ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "The site banner is temporarily unavailable.");
  return result.promotion ?? null;
}

export function mountPublicPromotion(header) {
  if (!header) return;
  let banner;
  let timer;
  let lastPromotion;
  let loading = false;

  function clearBanner() {
    window.clearInterval(timer);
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
      <p class="offer-banner-copy mb-0"><i class="bi bi-megaphone" aria-hidden="true"></i><strong></strong><span data-banner-message hidden></span></p>
      <div class="offer-banner-actions" hidden>
        <button type="button" class="offer-coupon" hidden><code></code><span>Copy code</span></button>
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
    message.textContent = promotion.message;
    message.hidden = !promotion.message;

    const actions = banner.querySelector(".offer-banner-actions");
    actions.hidden = !promotion.code && !promotion.href;
    const link = actions.querySelector("a");
    if (promotion.href) {
      link.href = promotion.href;
      link.querySelector("span").textContent = promotion.linkLabel;
      link.hidden = false;
    }
    if (promotion.code) {
      const coupon = actions.querySelector("button");
      const code = coupon.querySelector("code");
      const feedback = actions.querySelector("[data-copy-status]");
      code.textContent = promotion.code;
      coupon.hidden = false;
      coupon.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(promotion.code);
          coupon.querySelector("span").textContent = "Copied";
          feedback.textContent = "Coupon code copied.";
        } catch {
          const range = document.createRange();
          range.selectNodeContents(code);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          coupon.querySelector("span").textContent = "Code selected";
          feedback.textContent = "Coupon code selected. Use your device’s copy command.";
        }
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

export function mountAdminPromotion(panel) {
  if (!panel?.isConnected) return;
  panel.innerHTML = `
    <p class="admin-status mb-2" role="status" data-promotion-status>Loading banner…</p>
    <button class="btn btn-outline-navy" type="button" data-promotion-retry hidden>Try again</button>
    <form class="admin-promotion-form" hidden>
      <fieldset disabled>
        <div class="admin-promotion-fields">
          <label><span class="form-label">Banner type</span><select class="form-select" name="kind">
            <option value="offer">Special offer</option><option value="coupon">Coupon</option><option value="announcement">Announcement</option>
          </select></label>
          <label><span class="form-label">Title</span><input class="form-control" name="title" maxlength="70" required></label>
          <label class="admin-promotion-message"><span class="form-label">Message</span><textarea class="form-control" name="message" rows="3" maxlength="240"></textarea></label>
          <label><span class="form-label">Coupon code</span><input class="form-control" name="code" maxlength="32" pattern="[A-Za-z0-9_\\-]+" spellcheck="false" autocomplete="off"></label>
          <label><span class="form-label">End date and time (IST)</span><input class="form-control" name="expiresAt" type="datetime-local"></label>
          <label><span class="form-label">Button text</span><input class="form-control" name="linkLabel" maxlength="32"></label>
          <label><span class="form-label">Button link</span><input class="form-control" name="href" maxlength="500" inputmode="url" placeholder="/upcoming-departures"></label>
        </div>
        <div class="d-flex flex-wrap gap-2 mt-3">
          <button class="btn btn-primary-navy" type="submit">Publish banner</button>
          <button class="btn btn-outline-navy" type="button" data-promotion-unpublish hidden>Unpublish</button>
        </div>
      </fieldset>
    </form>`;
  const status = panel.querySelector("[data-promotion-status]");
  const retry = panel.querySelector("[data-promotion-retry]");
  const form = panel.querySelector("form");
  const fields = form.elements;
  const fieldset = form.querySelector("fieldset");
  const publish = form.querySelector('[type="submit"]');
  const unpublish = form.querySelector("[data-promotion-unpublish]");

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
    showStatus(published ? (expired ? "This banner has expired." : "Banner is live on the website.") : "No banner is currently published.");
  }

  async function load() {
    retry.hidden = true;
    showStatus("Loading banner…");
    try {
      const promotion = await readPromotion(adminEndpoint);
      if (promotion) {
        for (const name of ["kind", "title", "message", "code", "href", "linkLabel"]) fields.namedItem(name).value = promotion[name];
        if (promotion.expiresAt) fields.namedItem("expiresAt").value = new Date(Date.parse(promotion.expiresAt) + indiaOffset).toISOString().slice(0, 16);
      }
      updateCodeRequirement();
      showPublication(promotion);
      form.hidden = false;
      fieldset.disabled = false;
    } catch (error) {
      showStatus(error.message, true);
      retry.hidden = false;
    }
  }

  fields.namedItem("kind").addEventListener("change", updateCodeRequirement);
  retry.addEventListener("click", load);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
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
