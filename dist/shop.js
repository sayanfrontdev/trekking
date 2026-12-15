import { calculateGearCart, gearCategories, gearColour, gearDepartments, gearFreeShipping, gearLineKey, gearPaymentTestCart, gearProduct, gearProducts } from "./shop-catalog.js";

const pageSize = 8;
const cartKey = "trekking-gear-cart";
const orderKey = "trekking-gear-last-order";
const orderIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const paymentScript = "https://checkout.razorpay.com/v1/checkout.js";
const formatPrice = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const price = amount => formatPrice.format(amount / 100);
const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const icon = name => `<i class="bi bi-${name}" aria-hidden="true"></i>`;
const shopUrl = (params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value));
  return "/shop" + (query.size ? `?${query}` : "");
};
const categoryName = id => gearCategories.find(category => category.id === id)?.name || "All gear";
const departmentName = id => gearDepartments.find(department => department.id === id)?.name;
const normalizeGearSearch = value => value.toLowerCase().replace(/['’]/g, "");

function readStored(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}
function saveStored(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Use memory when storage is unavailable. */ }
}
function readCart() {
  try { return calculateGearCart(readStored(cartKey) || []).lines; }
  catch { return []; }
}

async function request(path, body, signal, method = body ? "POST" : "GET") {
  const response = await fetch(path, {
    cache: "no-store",
    method,
    ...(body && { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }),
    signal
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || "The shop is temporarily unavailable."), { retry: data.retry });
  return data;
}

let checkoutScript;
function loadPayment() {
  if (window.Razorpay) return Promise.resolve();
  checkoutScript ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = paymentScript;
    script.onload = () => window.Razorpay ? resolve() : reject(new Error("The payment window did not load."));
    script.onerror = () => {
      script.remove();
      reject(new Error("The payment window did not load. Please try again."));
    };
    document.head.append(script);
  }).catch(error => {
    checkoutScript = null;
    throw error;
  });
  return checkoutScript;
}

function navMarkup(view, savedOrder) {
  return `<div class="gear-navbar"><div class="gear-container gear-navbar-inner">
    <a class="gear-shop-link" href="/shop">${icon("compass")} Gear Shop</a>
    <nav aria-label="Shop navigation" class="gear-nav-links">
      <a href="/shop"${view === "catalog" ? ' aria-current="page"' : ""}>Browse gear</a>
      ${savedOrder ? `<a href="${shopUrl({ order: savedOrder })}">Order status</a>` : ""}
      <a href="${shopUrl({ view: "cart" })}" class="gear-cart-link"${view === "cart" ? ' aria-current="page"' : ""}>${icon("bag")} Cart <span data-gear-cart-count>0</span></a>
    </nav>
  </div></div>`;
}

function imageMarkup(product, loading = "lazy", alt = `${product.name} in ${product.color.toLowerCase()}`) {
  const source = new URL(`/api/site-assets/${product.image.split("/").pop()}`, location.origin).href;
  return `<img src="${source}" class="gear-product-photo" alt="${escape(alt)}" loading="${loading}" width="362" height="362">`;
}

function productCard(product) {
  const href = shopUrl({ product: product.id });
  return `<article class="gear-product-card">
    <a href="${href}" class="gear-product-image" tabindex="-1" aria-hidden="true">${imageMarkup(product)}</a>
    <div class="gear-product-copy">
      <p class="gear-product-type">${categoryName(product.category)} <span aria-hidden="true">·</span> ${product.spec}</p>
      <h3><a href="${href}">${product.name}</a></h3>
      <p class="gear-product-color">${product.color}</p>
      <div class="gear-product-actions"><strong>${price(product.price)}</strong>
        ${product.sizes.length
          ? `<a class="gear-icon-button" href="${href}" aria-label="Choose size for ${product.name}">${icon("arrow-up-right")}</a>`
          : `<button class="gear-icon-button" type="button" data-gear-add="${product.id}" aria-label="Add ${product.name} to cart">${icon("bag-plus")}</button>`}
      </div>
    </div>
  </article>`;
}

function paymentTestCard() {
  const href = shopUrl({ view: "checkout", "payment-test": 1 });
  return `<article class="gear-product-card gear-payment-test-card">
    <a href="${href}" class="gear-product-image" tabindex="-1" aria-hidden="true">${icon("credit-card")}</a>
    <div class="gear-product-copy">
      <p class="gear-product-type">Test only</p>
      <h3><a href="${href}">Payment test</a></h3>
      <p class="gear-product-color">Live ₹1 charge. No shipment.</p>
      <div class="gear-product-actions"><strong>${price(gearPaymentTestCart.total)}</strong>
        <a class="gear-icon-button" href="${href}" aria-label="Open ₹1 payment test">${icon("arrow-up-right")}</a>
      </div>
    </div>
  </article>`;
}

function pagination(page, pageCount, filters) {
  if (pageCount <= 1) return "";
  const link = (target, label, attrs = "") => `<a href="${escape(shopUrl({ ...filters, page: target > 1 ? target : "" }))}" ${attrs}>${label}</a>`;
  return `<nav class="gear-pagination" aria-label="Product pages">
    ${page > 1 ? link(page - 1, icon("chevron-left"), 'aria-label="Previous page"') : ""}
    ${Array.from({ length: pageCount }, (_, index) => link(index + 1, index + 1, index + 1 === page ? 'aria-current="page"' : "")).join("")}
    ${page < pageCount ? link(page + 1, icon("chevron-right"), 'aria-label="Next page"') : ""}
  </nav>`;
}

function catalogMarkup(params) {
  const category = gearCategories.some(item => item.id === params.get("category")) ? params.get("category") : "";
  const department = gearDepartments.find(item => item.id === params.get("department"));
  const query = (params.get("q") || "").trim().slice(0, 100);
  const sort = ["low", "high", "name"].includes(params.get("sort")) ? params.get("sort") : "";
  const terms = normalizeGearSearch(query).split(/\s+/).filter(Boolean);
  const matched = gearProducts.filter(product => {
    const searchable = normalizeGearSearch([product.name, product.color, product.spec, product.description, categoryName(product.category), departmentName(product.department)].join(" "));
    return (!department || department.id === product.department) && (!category || category === product.category) && terms.every(term =>
      gearDepartments.some(item => term === item.id) ? term === product.department : searchable.includes(term));
  });
  if (sort === "low") matched.sort((a, b) => a.price - b.price);
  if (sort === "high") matched.sort((a, b) => b.price - a.price);
  if (sort === "name") matched.sort((a, b) => a.name.localeCompare(b.name));
  const testProduct = gearPaymentTestCart.lines[0];
  if (!department && !category && terms.every(term => `1 rs rupee ${testProduct.name}`.includes(term))) matched.unshift(testProduct);
  const pageCount = Math.max(1, Math.ceil(matched.length / pageSize));
  const requested = Number(params.get("page"));
  const page = Number.isSafeInteger(requested) ? Math.min(pageCount, Math.max(1, requested)) : 1;
  const start = (page - 1) * pageSize;
  const filters = { department: department?.id, category, q: query, sort };
  const filtered = Boolean(department || category || query);
  return `
    ${filtered ? `<section class="gear-container gear-page-title"><a class="gear-back" href="/shop">${icon("arrow-left")} All gear</a><h1>${query ? `Results for “${escape(query)}”` : [department?.name, category && categoryName(category)].filter(Boolean).join(" · ")}</h1></section>`
      : `<section class="gear-container gear-hero-wrap"><div class="gear-hero">
         <div class="gear-hero-content"><img src="/api/site-assets/logo-dark.svg" alt="TREKKING" width="112" height="34">
         <h1>Gear for the<br>long way.</h1><p>Packs, layers, and trail essentials for days outdoors.</p>
         <a class="gear-button gear-button-light" href="#gear-products">Explore the collection ${icon("arrow-down-right")}</a></div>
       </div></section>`}
    <div class="gear-container">
      <nav class="gear-departments${filtered ? " gear-departments-compact" : ""}" aria-label="Shop departments">
        ${gearDepartments.map(item => `<a href="${shopUrl({ department: item.id })}"${item === department ? ' aria-current="page"' : ""}>
          ${filtered ? "" : `<span class="gear-department-image">${imageMarkup(gearProduct(item.featured), "lazy", "")}</span>`}
          <span class="gear-department-label">${item.name}${icon("arrow-up-right")}</span>
        </a>`).join("")}
      </nav>
      <nav class="gear-categories" aria-label="Product categories">
        ${[{ id: "", name: "All gear", icon: "grid" }, ...gearCategories].map(item =>
          `<a href="${escape(shopUrl({ ...filters, category: item.id }))}"${item.id === category ? ' aria-current="page"' : ""}>${icon(item.icon)} ${item.name}</a>`).join("")}
      </nav>
      <section class="gear-catalog" id="gear-products" aria-labelledby="gear-catalog-heading">
        <div class="gear-catalog-head"><div><h2 id="gear-catalog-heading">${filtered ? "Shop results" : "The gear collection"}</h2>
          <p>${matched.length ? `Showing ${start + 1}–${Math.min(start + pageSize, matched.length)} of ${matched.length} products` : "0 products"}</p></div>
          <form class="gear-filters" action="/shop" method="get" role="search" aria-label="Search and sort products">
            ${department ? `<input type="hidden" name="department" value="${department.id}">` : ""}
            ${category ? `<input type="hidden" name="category" value="${category}">` : ""}
            <div class="gear-search"><label class="visually-hidden" for="gear-search">Search gear</label><input id="gear-search" type="search" name="q" maxlength="100" value="${escape(query)}" placeholder="Search gear…"><button type="submit" aria-label="Search gear">${icon("search")}</button></div>
            <div class="gear-sort"><label for="gear-sort">Sort by</label><select id="gear-sort" name="sort">
              ${[["", "Featured"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["name", "Name A–Z"]].map(([value, label]) => `<option value="${value}"${sort === value ? " selected" : ""}>${label}</option>`).join("")}
            </select></div>
          </form>
        </div>
        ${matched.length ? `<div class="gear-product-grid">${matched.slice(start, start + pageSize).map(product => product === testProduct ? paymentTestCard() : productCard(product)).join("")}</div>${pagination(page, pageCount, filters)}`
          : `<div class="gear-empty"><h3>No matching gear</h3><p>Try a different search or browse the full collection.</p><a href="/shop" class="gear-button">Show all gear</a></div>`}
      </section>
    </div>`;
}

function productMarkup(product) {
  if (!product) return `<section class="gear-container gear-page-title"><h1>Product unavailable</h1><a class="gear-button" href="/shop">Browse gear</a></section>`;
  const similar = gearProducts.filter(item => item.category === product.category && item !== product).slice(0, 4);
  return `<div class="gear-container">
    <nav class="gear-breadcrumb" aria-label="Product breadcrumb"><a href="/shop">Gear Shop</a>${product.department ? `${icon("chevron-right")}<a href="${shopUrl({ department: product.department })}">${departmentName(product.department)}</a>` : ""}${icon("chevron-right")}<a href="${shopUrl({ department: product.department, category: product.category })}">${categoryName(product.category)}</a></nav>
    <article class="gear-detail">
      <div class="gear-detail-gallery"><div class="gear-detail-image" data-gear-photo>
        ${imageMarkup(product, "eager")}<canvas class="gear-colour-preview" aria-hidden="true" hidden></canvas>
        <img class="gear-photo-mark" src="/api/site-assets/logo.svg" width="94" height="27" alt="">
      </div></div>
      <div class="gear-detail-copy"><p class="gear-product-type">TREKKING <span aria-hidden="true">·</span> ${product.spec}</p><h1>${product.name}</h1>
      <p class="gear-detail-price">${price(product.price)}</p><p>${escape(product.description)}</p>
      <form class="gear-add-form" data-gear-product="${product.id}">
        <fieldset class="gear-colour-picker">
          <legend>Colour <span aria-live="polite" data-gear-colour-name>${escape(product.color)}</span></legend>
          <div class="gear-colour-options">${product.colours.map(colour => `<label>
            <input type="radio" name="colour" value="${colour.id}"${!colour.id ? " checked" : ""}>
            <span>${colour.swatch ? `<i style="--gear-swatch:${colour.swatch}" aria-hidden="true"></i>` : ""}${escape(colour.name)}</span>
          </label>`).join("")}</div>
          <p class="gear-colour-note" data-gear-colour-note hidden>Digital colour preview. The actual shade may vary.</p>
        </fieldset>
        <div class="gear-purchase-options">
          ${product.sizes.length ? `<div class="gear-purchase-field gear-size-field"><label for="gear-size">Size</label><select id="gear-size" name="size" required><option value="">Choose a size</option>${product.sizes.map(size => `<option>${size}</option>`).join("")}</select></div>` : ""}
          <div class="gear-purchase-field">
            <label for="gear-quantity">Quantity</label>
            <div class="gear-quantity-control">
              <button type="button" data-gear-quantity-step="down" aria-label="Decrease quantity" aria-disabled="true">${icon("dash")}</button>
              <input id="gear-quantity" name="quantity" type="number" inputmode="numeric" min="1" max="10" value="1" required>
              <button type="button" data-gear-quantity-step="up" aria-label="Increase quantity" aria-disabled="false">${icon("plus")}</button>
            </div>
          </div>
        </div>
        <div class="gear-buy-actions"><button type="submit" class="gear-button" value="add">${icon("bag-plus")} Add to cart</button><button type="submit" class="gear-button gear-button-outline" value="buy">Buy now</button></div>
      </form>
      <p class="gear-delivery-note">${icon("truck")} Delivery within India. Free shipping on orders of ${price(gearFreeShipping)} or more.</p></div>
    </article>
    <section class="gear-product-details" aria-labelledby="gear-detail-title">
      <h2 id="gear-detail-title">Product details</h2>
      <dl class="gear-specs">
        <div><dt>Best for</dt><dd>${escape(product.details[0])}</dd></div>
        <div><dt>Specification</dt><dd>${escape(product.spec)}</dd></div>
      </dl>
      <p>${escape(product.details[1])}</p>
    </section>
    ${reviewMarkup()}
    <section class="gear-related" aria-labelledby="gear-related-title"><h2 id="gear-related-title">More ${categoryName(product.category).toLowerCase()}</h2><div class="gear-product-grid">${similar.map(productCard).join("")}</div></section>
  </div>`;
}

function mountProductQuantity(root, signal) {
  const input = root.querySelector("#gear-quantity");
  const [decrease, increase] = root.querySelectorAll("[data-gear-quantity-step]");
  function updateButtons() {
    decrease.setAttribute("aria-disabled", String(input.valueAsNumber <= Number(input.min)));
    increase.setAttribute("aria-disabled", String(input.valueAsNumber >= Number(input.max)));
  }
  input.addEventListener("input", updateButtons, { signal });
  for (const button of [decrease, increase]) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") === "true") return;
      if (button === decrease) input.stepDown();
      else input.stepUp();
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, { signal });
  }
}

function mountProductPhoto(root, product, signal) {
  const frame = root.querySelector("[data-gear-photo]");
  const gallery = frame.parentElement;
  const image = frame.querySelector(".gear-product-photo");
  const canvas = frame.querySelector("canvas");
  const form = root.querySelector("[data-gear-product]");
  const name = form.querySelector("[data-gear-colour-name]");
  const note = form.querySelector("[data-gear-colour-note]");
  let original;

  function previewColour() {
    const option = gearColour(product, form.elements.colour.value);
    const isPreview = Boolean(option.swatch);
    name.textContent = option.name;
    image.alt = `${product.name} in ${option.name.toLowerCase()}${isPreview ? " (digital preview)" : ""}`;
    note.hidden = !isPreview;
    canvas.hidden = true;
    if (!isPreview || !image.naturalWidth) return;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    if (!original) {
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      context.drawImage(image, 0, 0);
      original = context.getImageData(0, 0, canvas.width, canvas.height);
    }
    const preview = context.createImageData(original);
    const pixels = original.data;
    const tint = option.swatch.slice(1).match(/../g).map(pair => parseInt(pair, 16));
    const corner = (canvas.width - 1) * 4;
    const backdrop = [0, 1, 2].map(channel => (pixels[channel] + pixels[corner + channel]) / 2);
    for (let pixel = 0; pixel < pixels.length; pixel += 4) {
      const r = pixels[pixel], g = pixels[pixel + 1], b = pixels[pixel + 2];
      const lightness = r * .2126 + g * .7152 + b * .0722;
      const distance = Math.hypot(r - backdrop[0], g - backdrop[1], b - backdrop[2]);
      const blend = Math.min(1, Math.max(0, (distance - 35) / 85)) * Math.min(1, Math.max(0, (240 - lightness) / 68));
      for (let channel = 0; channel < 3; channel++) {
        const shaded = Math.min(255, Math.max(0, tint[channel] + (lightness - 95) * .65));
        preview.data[pixel + channel] = pixels[pixel + channel] * (1 - blend) + shaded * blend;
      }
      preview.data[pixel + 3] = pixels[pixel + 3];
    }
    context.putImageData(preview, 0, 0);
    canvas.hidden = false;
  }

  form.addEventListener("change", event => {
    if (event.target.name === "colour") previewColour();
  }, { signal });
  image.addEventListener("load", () => { original = null; previewColour(); }, { signal });
  previewColour();

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const resetTilt = () => frame.style.removeProperty("transform");
  gallery.addEventListener("pointermove", event => {
    if (motion.matches || event.pointerType !== "mouse") return;
    const bounds = gallery.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    frame.style.transform = `translate3d(${x * 12}px, ${y * 12}px, 0) rotateX(${-y * 14}deg) rotateY(${x * 14}deg)`;
  }, { passive: true, signal });
  gallery.addEventListener("pointerleave", resetTilt, { signal });
  motion.addEventListener("change", resetTilt, { signal });
}

function reviewMarkup() {
  return `<section class="gear-reviews" aria-labelledby="gear-reviews-title" data-gear-reviews>
    <h2 id="gear-reviews-title">Customer reviews</h2>
    <div class="gear-reviews-layout">
      <div>
        <p class="gear-review-summary" data-gear-review-summary aria-live="polite">Loading reviews…</p>
        <ol class="gear-review-list" data-gear-review-list></ol>
        <button type="button" class="gear-button gear-button-outline" data-gear-review-more hidden>More reviews</button>
        <button type="button" class="gear-button gear-button-outline" data-gear-review-retry hidden>Retry reviews</button>
      </div>
      <div>
        <button type="button" class="gear-button gear-button-outline" data-gear-review-guest data-open-auth hidden>Sign in to review</button>
        <form class="gear-review-form" hidden>
          <div class="gear-review-rating">
            <h3 data-gear-review-heading>Write a review</h3>
            <fieldset><legend>Your rating</legend><div class="gear-rating-options">
            ${[1, 2, 3, 4, 5].map(rating => `<label><input type="radio" name="rating" value="${rating}" aria-label="${rating} ${rating === 1 ? "star" : "stars"}" required><span aria-hidden="true">★</span></label>`).join("")}
            </div></fieldset>
          </div>
          <div class="gear-review-entry">
            <label for="gear-review-body">Your review</label>
            <textarea id="gear-review-body" name="body" rows="3" minlength="10" maxlength="1200" required></textarea>
            <button type="submit" class="gear-button">Save review</button>
          </div>
        </form>
        <p class="gear-checkout-status" data-gear-review-status role="status"></p>
      </div>
    </div>
  </section>`;
}

function mountProductReviews(root, product, signal) {
  const section = root.querySelector("[data-gear-reviews]");
  const form = section.querySelector("form");
  const summary = section.querySelector("[data-gear-review-summary]");
  const list = section.querySelector("[data-gear-review-list]");
  const status = section.querySelector("[data-gear-review-status]");
  const more = section.querySelector("[data-gear-review-more]");
  const retry = section.querySelector("[data-gear-review-retry]");
  const endpoint = `/api/shop/products/${product.id}/reviews`;
  let next;
  let generation = 0;

  function stars(rating) {
    const count = Math.round(rating);
    return `<span class="gear-stars" aria-hidden="true">${"★".repeat(count)}${"☆".repeat(5 - count)}</span>`;
  }

  function paint(result, append) {
    summary.innerHTML = result.count
      ? `${stars(result.average)} <strong>${result.average.toFixed(1)} out of 5</strong> · ${result.count} ${result.count === 1 ? "review" : "reviews"}`
      : "No reviews yet.";
    const markup = result.reviews.map(review => `<li>
      <div class="gear-review-meta"><strong>${escape(review.name)}</strong><span>${orderDateText(review.updatedAt)}</span></div>
      <div>${stars(review.rating)}<span class="visually-hidden">${review.rating} out of 5 stars</span></div>
      <p>${escape(review.body)}</p>
    </li>`).join("");
    if (append) list.insertAdjacentHTML("beforeend", markup);
    else {
      list.innerHTML = markup;
      section.querySelector("[data-gear-review-guest]").hidden = result.signedIn;
      form.hidden = !result.signedIn;
      form.querySelector("[data-gear-review-heading]").textContent = result.mine ? "Edit your review" : "Write a review";
      form.elements.rating.value = result.mine?.rating ?? "";
      form.elements.body.value = result.mine?.body ?? "";
    }
    next = result.next;
    more.hidden = next === null;
    retry.hidden = true;
  }

  async function load(offset) {
    const version = ++generation;
    more.disabled = retry.disabled = true;
    try {
      const result = await request(offset ? `${endpoint}?offset=${offset}` : endpoint, null, signal);
      if (!signal.aborted && version === generation) paint(result, Boolean(offset));
    } catch {
      if (!signal.aborted && version === generation) {
        if (offset) status.textContent = "More reviews could not be loaded. Please try again.";
        else {
          summary.textContent = "Reviews are temporarily unavailable.";
          retry.hidden = false;
        }
      }
    } finally {
      if (version === generation) more.disabled = retry.disabled = false;
    }
  }

  more.addEventListener("click", () => { status.textContent = ""; load(next); }, { signal });
  retry.addEventListener("click", () => load(), { signal });
  window.addEventListener("trekking-auth-state", () => load(), { signal });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button");
    if (button.disabled) return;
    const version = ++generation;
    button.disabled = more.disabled = true;
    status.textContent = "Saving review…";
    try {
      const result = await request(endpoint, { rating: Number(form.elements.rating.value), body: form.elements.body.value }, signal);
      if (!signal.aborted && version === generation) {
        paint(result, false);
        status.textContent = "Review saved.";
      }
    } catch (error) {
      if (!signal.aborted && version === generation) status.textContent = error.message;
    } finally {
      button.disabled = false;
      if (version === generation) more.disabled = false;
    }
  }, { signal });
  load();
}

function totalsMarkup(cart) {
  return `<dl class="gear-total-lines"><div><dt>Subtotal</dt><dd>${price(cart.subtotal)}</dd></div><div><dt>Shipping</dt><dd>${cart.shipping ? price(cart.shipping) : "Free"}</dd></div><div class="gear-total"><dt>Total</dt><dd>${price(cart.total)}</dd></div></dl>`;
}

function cartMarkup(cart, props) {
  if (!cart.lines.length) return `<section class="gear-empty"><h2>Your cart is empty</h2><p>Explore the collection and find the gear you need.</p><a class="gear-button" href="/shop">Browse gear</a></section>`;
  return `<div class="gear-order-layout">
    <ul class="gear-cart-list">${cart.lines.map((line, index) => {
      const product = gearProduct(line.productId);
      return `<li class="gear-cart-row">
        <a href="${shopUrl({ product: product.id })}" class="gear-cart-image" tabindex="-1" aria-hidden="true">${imageMarkup(product)}</a>
        <div class="gear-cart-copy"><h2><a href="${shopUrl({ product: product.id })}">${product.name}</a></h2>
        <p>${escape(line.colourName || product.color)}${line.size ? ` · ${line.size}` : ""}</p>
        ${props ? `<label class="visually-hidden" for="gear-line-${index}">Quantity for ${product.name}${line.size ? ` (${line.size})` : ""}</label>
        <select id="gear-line-${index}" data-gear-line="${index}">${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}"${line.quantity === i + 1 ? " selected" : ""}>${i + 1}</option>`).join("")}</select>
        <button class="gear-link-button" type="button" data-gear-remove="${index}" aria-label="Remove ${product.name}${line.size ? ` (${line.size})` : ""}">Remove</button>`
        : `<p>Quantity ${line.quantity}</p>`}</div><strong>${price(line.quantity * line.price)}</strong>
      </li>`;
    }).join("")}</ul>
    <aside class="gear-summary"><h2>Order summary</h2>${totalsMarkup(cart)}
      ${props ? `<a href="${shopUrl({ view: "checkout" })}" class="gear-button">Continue to checkout ${icon("arrow-right")}</a>` : ""}
    </aside>
  </div>`;
}

function checkoutForm() {
  return `<form class="gear-checkout-form">
    <h2>Delivery details</h2>
    <div class="gear-field-grid">
      <label>Full name<input name="name" autocomplete="name" required minlength="2" maxlength="100"></label>
      <label>Email address<input name="email" type="email" autocomplete="email" required maxlength="254"></label>
      <label>Mobile number<input name="phone" type="tel" autocomplete="tel" required maxlength="20" placeholder="+91"></label>
      <label>PIN code<input name="pin" autocomplete="postal-code" inputmode="numeric" pattern="[1-9][0-9]{5}" required maxlength="6"></label>
      <label class="gear-field-wide">Street address<textarea name="address" autocomplete="street-address" required minlength="8" maxlength="200" rows="2"></textarea></label>
      <label>City<input name="city" autocomplete="address-level2" required minlength="2" maxlength="80"></label>
      <label>State or union territory<input name="state" autocomplete="address-level1" required minlength="2" maxlength="80"></label>
    </div>
    <p class="gear-delivery-note">${icon("geo-alt")} Delivery country: India</p>
    <h2>Payment</h2>
    <p>Continue to Razorpay to choose from the payment methods available for your order, such as UPI, cards, or net banking.</p>
    <p><a href="/privacy-policy">Privacy policy</a> · <a href="/contact">Questions about delivery or returns?</a></p>
    <button class="gear-button" type="submit">${icon("lock")} Continue to Razorpay</button>
    <p class="gear-checkout-status" data-gear-payment-status role="status"></p>
  </form>`;
}

function pageHeading(title, href = "/shop", label = "Continue shopping") {
  return `<header class="gear-page-title"><a href="${href}" class="gear-back">${icon("arrow-left")} ${label}</a><h1>${title}</h1></header>`;
}

const orderDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const orderDateText = value => orderDate.format(new Date(value));
const estimatedArrivalText = value => orderDateText(`${value}T00:00:00+05:30`);

function orderReceipt(order, paymentCheck) {
  const paid = order.status === "paid";
  const pending = order.status === "ready";
  const test = order.paymentTest || order.mode === "test";
  const canPay = pending && paymentCheck === "unpaid";
  const estimate = order.estimatedDelivery ? estimatedArrivalText(order.estimatedDelivery) : "";
  const title = test && paid ? "Payment test successful" : order.deliveredAt ? "Order delivered"
    : order.shippedAt ? "Your order has shipped" : paid ? "Order confirmed"
      : canPay ? "Awaiting payment" : pending ? "Checking your payment"
        : order.status === "creating" ? "Checkout is starting" : "Checkout did not start";
  const paymentDetail = {
    unpaid: "Razorpay hasn’t recorded a successful payment for this order. If you already paid, check the payment ID on your Razorpay receipt before retrying.",
    processing: "Razorpay is processing a payment for this order. Check back shortly.",
    checking: "A payment check is in progress. We’ll check again shortly.",
    unavailable: "We couldn’t confirm payment with Razorpay right now. If you already paid, check again before retrying."
  }[paymentCheck];
  const detail = test && paid ? "This payment test is complete. No gear will ship."
    : order.deliveredAt ? `Delivered on ${orderDateText(order.deliveredAt)}.`
      : paid ? "Your payment is confirmed. Delivery updates will appear here."
        : pending ? paymentDetail || "We’re checking the payment for this order."
          : "Check the status again or return to your cart.";
  const steps = [
    ["bag-check", "Order placed", order.createdAt, "Order received"],
    ["shield-check", "Payment confirmed", order.paidAt || (paid ? true : null), "Awaiting payment confirmation"],
    ...(!test ? [
      ["truck", "Shipped", order.shippedAt, "Awaiting dispatch"],
      ["box-seam", "Delivered", order.deliveredAt, estimate ? `Expected ${estimate}` : "Arrival date pending"]
    ] : [])
  ];
  const current = steps.findIndex(([, , completed]) => !completed);
  const retryLink = shopUrl({ view: "checkout", "payment-test": order.paymentTest ? 1 : null, new: 1 });
  return `<div class="gear-order-layout">
    <div class="gear-receipt-main">
      <section class="gear-checkout-notice gear-receipt-status" aria-labelledby="gear-receipt-title">
        <span class="gear-receipt-icon${paid ? " is-complete" : ""}">${icon(paid ? "check-circle-fill" : "clock-history")}</span>
        <div><h2 id="gear-receipt-title" tabindex="-1">${title}</h2><p>${detail}</p>
        ${paid && !test && !order.deliveredAt ? `<p class="gear-receipt-arrival"><strong>Estimated arrival</strong> ${estimate || "We’ll share a date once it’s confirmed."}</p>` : ""}
        ${!paid || (!test && !order.deliveredAt) ? `<div class="gear-buy-actions">
          <button type="button" class="gear-button gear-button-outline" data-gear-refresh>Refresh status</button>
          ${canPay ? '<button type="button" class="gear-button" data-gear-resume hidden>Continue to Razorpay</button>' : ""}
        </div>` : ""}
        ${pending ? `<details class="gear-payment-reference" data-gear-payment-reference>
          <summary>Already paid? Check your Razorpay payment ID</summary>
          <form class="gear-buy-actions">
            <label>Razorpay payment ID<input name="paymentId" required pattern="pay_[A-Za-z0-9]{8,40}" maxlength="44" placeholder="pay_…" autocapitalize="off" spellcheck="false"></label>
            <button type="submit" class="gear-button gear-button-outline">Check payment</button>
          </form>
        </details>` : ""}
        ${canPay || order.status === "creation_failed" ? `<p class="gear-receipt-retry"><a class="gear-back" href="${retryLink}">Start a new checkout</a></p>` : ""}
        <p class="gear-checkout-status" role="status" data-gear-order-message></p></div>
      </section>
      <section class="gear-checkout-notice" aria-labelledby="gear-timeline-title">
        <h2 id="gear-timeline-title">${test ? "Test progress" : "Order progress"}</h2>
        <ol class="gear-order-timeline">${steps.map(([symbol, label, completed, queued], index) =>
          `<li class="${completed ? "is-complete" : index === current ? "is-current" : ""}"${current === index ? ' aria-current="step"' : ""}>
            <span class="gear-order-step-icon">${icon(completed ? "check-lg" : symbol)}</span>
            <div><strong>${label}</strong><p>${typeof completed === "number" ? orderDateText(completed) : completed ? "Complete" : queued}</p></div>
          </li>`).join("")}</ol>
      </section>
    </div>
    <aside class="gear-summary gear-receipt-summary">
      <h2>Order summary</h2>
      <dl class="gear-receipt-reference"><dt>Order reference</dt><dd>${escape(order.id)}</dd></dl>
      ${order.items?.length ? `<ul class="gear-receipt-items">${order.items.map(line => {
        const product = gearProduct(line.productId);
        return `<li>${product ? `<span class="gear-receipt-thumb">${imageMarkup(product)}</span>` : ""}
          <div><strong>${escape(line.name)}</strong><span>${[line.colourName, line.size, `Qty ${line.quantity}`].filter(Boolean).map(escape).join(" · ")}</span></div>
          <strong>${price(line.price * line.quantity)}</strong></li>`;
      }).join("")}</ul>` : ""}
      ${totalsMarkup({ subtotal: order.subtotal ?? order.amount, shipping: order.shipping ?? 0, total: order.amount })}
      <a class="gear-button gear-button-outline" href="/contact">Get order help</a>
    </aside>
  </div>`;
}

export function mountGearShop(root, signal) {
  const params = new URLSearchParams(location.search);
  const requestedOrder = params.get("order");
  const orderId = orderIdPattern.test(requestedOrder) ? requestedOrder : null;
  const productId = params.get("product");
  const product = gearProduct(productId);
  const view = orderId ? "order" : productId ? "product" : ["cart", "checkout"].includes(params.get("view")) ? params.get("view") : "catalog";
  const paymentTest = view === "checkout" && params.get("payment-test") === "1";
  let items = readCart();
  const savedOrder = readStored(orderKey);
  let lastOrder = orderIdPattern.test(savedOrder?.id) ? savedOrder : null;
  const receipt = value => shopUrl({ order: value });
  const updateCartCount = () => {
    const total = calculateGearCart(items).quantity;
    const count = root.querySelector("[data-gear-cart-count]");
    count.textContent = total;
    count.parentElement.setAttribute("aria-label", `Cart, ${total} item${total === 1 ? "" : "s"}`);
  };
  root.innerHTML = `${navMarkup(view, lastOrder?.id)}<div data-gear-view></div><p class="gear-toast" role="status" data-gear-feedback></p>`;
  const content = root.querySelector("[data-gear-view]");
  const feedback = root.querySelector("[data-gear-feedback]");
  let feedbackTimer;
  const notify = message => {
    feedback.textContent = message;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { feedback.textContent = ""; }, 3200);
  };
  signal.addEventListener("abort", () => clearTimeout(feedbackTimer), { once: true });
  const saveCart = () => { saveStored(cartKey, items); updateCartCount(); };
  const add = (id, quantity = 1, size = "", colour = "") => {
    const current = gearProduct(id);
    if (!gearColour(current, colour)) return false;
    const key = gearLineKey({ productId: id, size, colour });
    const existing = items.find(item => gearLineKey(item) === key);
    if (existing && existing.quantity + quantity > 10) { notify("You can add up to 10 of each item and size."); return false; }
    if (!existing && items.length >= 24) { notify("Your cart can hold up to 24 different items."); return false; }
    if (existing) existing.quantity += quantity;
    else items.push({ productId: id, quantity, size, ...(colour ? { colour } : {}) });
    saveCart();
    notify(`Added ${current.name} to your cart.`);
    return true;
  };
  const renderCart = () => {
    content.innerHTML = `<section class="gear-container gear-order-view">${pageHeading("Your cart")}<div data-gear-cart-body>${cartMarkup(calculateGearCart(items), true)}</div></section>`;
  };

  function rememberOrder(order) {
    lastOrder = { id: order.id, items: order.items.map(({ productId, quantity, size, colour }) => ({ productId, quantity, size, colour })) };
    saveStored(orderKey, lastOrder);
  }
  function clearPaidItems(order) {
    if (order.status !== "paid" || lastOrder?.id !== order.id || !Array.isArray(lastOrder.items)) return;
    items = readCart().map(item => {
      const bought = lastOrder.items.find(line => gearLineKey(line) === gearLineKey(item));
      return { ...item, quantity: item.quantity - (bought?.quantity || 0) };
    }).filter(item => item.quantity > 0);
    lastOrder.items = null;
    saveStored(orderKey, lastOrder);
    saveCart();
  }

  let activePayment;
  async function openPayment(order, key, prefill, button, message, update) {
    button.disabled = true;
    message.textContent = "Opening secure checkout…";
    try {
      await loadPayment();
      if (signal.aborted) return;
      const siteTheme = getComputedStyle(root);
      const payment = new window.Razorpay({
        key, order_id: order.providerOrderId, amount: order.amount, currency: order.currency, name: "TREKKING Gear",
        image: new URL("/api/site-assets/favicon.svg", location.origin).href,
        prefill,
        theme: {
          color: siteTheme.getPropertyValue("--brand").trim() || "#c84a00",
          backdrop_color: siteTheme.getPropertyValue("--gear-bg").trim() || "#faf8f4"
        },
        modal: { ondismiss: () => {
          activePayment = null;
          button.disabled = false;
          message.textContent = "Checkout closed. You can reopen it or check payment status.";
        } },
        handler: async result => {
          message.textContent = "Verifying payment…";
          try {
            const { order: verified } = await request("/api/shop/verify", {
              id: order.id, paymentId: result.razorpay_payment_id, signature: result.razorpay_signature
            }, signal);
            clearPaidItems(verified);
          } catch { /* Order status remains available while a payment is reconciled. */ }
          activePayment = null;
          button.disabled = false;
          if (!signal.aborted) update();
        }
      });
      activePayment = payment;
      payment.on("payment.failed", () => { message.textContent = "Payment was declined. You can try a different method in checkout."; });
      payment.open();
    } catch (error) {
      button.disabled = false;
      message.textContent = error.message;
    }
  }
  signal.addEventListener("abort", () => activePayment?.close(), { once: true });

  async function renderCheckout() {
    const cart = paymentTest ? gearPaymentTestCart : calculateGearCart(items);
    const heading = pageHeading(paymentTest ? "₹1 payment test" : "Checkout", shopUrl({ view: "cart" }), "Back to cart");
    content.innerHTML = `<section class="gear-container gear-order-view">${heading}${cart.lines.length
      ? `<div class="gear-order-layout"><div data-gear-checkout><p role="status">Checking payment availability…</p></div><aside class="gear-summary"><h2>Order summary</h2>${totalsMarkup(cart)}</aside></div>`
      : cartMarkup(cart, false)}</section>`;
    if (!cart.lines.length) return;
    const panel = content.querySelector("[data-gear-checkout]");
    const configUrl = paymentTest ? "/api/shop/config?payment-test=1" : "/api/shop/config";
    const config = await request(configUrl, null, signal).catch(error => ({ error: error.message }));
    if (signal.aborted) return;
    if (paymentTest && config.mode !== "live") {
      panel.innerHTML = `<div class="gear-checkout-notice"><p role="status">${escape(config.error || "The ₹1 payment test requires live Razorpay checkout.")}</p></div>`;
      return;
    }
    if (!config.mode || config.mode === "unavailable") {
      panel.innerHTML = '<div class="gear-checkout-notice"><h2>Online checkout is unavailable</h2><p>Your cart is saved. Contact TREKKING about gear availability.</p><a href="/contact" class="gear-button gear-button-outline">Contact the team</a></div>';
      return;
    }
    if (!paymentTest && lastOrder?.items && params.get("new") !== "1") {
      const latest = await request(`/api/shop/orders/${lastOrder.id}`, null, signal).catch(() => null);
      if (signal.aborted) return;
      if (latest?.order.status === "ready") {
        panel.innerHTML = `<div class="gear-checkout-notice"><h2>You have an open checkout</h2><p>Review the payment status before starting another order.</p><a class="gear-button" href="${receipt(latest.order.id)}">View order status</a></div>`;
        return;
      }
      if (latest?.order.status === "paid") {
        clearPaidItems(latest.order);
        renderCheckout();
        return;
      }
    }
    const notice = paymentTest ? "Razorpay will charge ₹1 for this payment test. No gear will ship."
      : config.mode === "test" ? "Test checkout. Use Razorpay test payment details." : "";
    panel.innerHTML = `${notice ? `<p class="gear-test-note" role="note">${notice}</p>` : ""}${checkoutForm()}`;
    const form = panel.querySelector("form");
    let attemptId;
    form.addEventListener("input", () => { attemptId = undefined; }, { signal });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector("button");
      if (button.disabled) return;
      const message = form.querySelector("[data-gear-payment-status]");
      const delivery = Object.fromEntries(new FormData(form));
      const payloadItems = cart.lines.map(({ productId, quantity, size, colour }) => ({ productId, quantity, size, colour }));
      attemptId ||= crypto.randomUUID();
      button.disabled = true;
      message.textContent = "Creating your order…";
      try {
        const { order, key } = await request("/api/shop/orders", { id: attemptId, items: payloadItems, delivery, paymentTest }, signal);
        if (!paymentTest) rememberOrder(order);
        if (order.status === "paid") return location.assign(receipt(order.id));
        await openPayment(order, key, { name: delivery.name, email: delivery.email, contact: delivery.phone }, button, message,
          () => location.assign(receipt(order.id)));
        if (!signal.aborted && message.textContent.startsWith("Opening")) message.textContent = "Complete your payment in the Razorpay window.";
        if (!signal.aborted && !form.querySelector("[data-gear-order-status-link]")) {
          const link = document.createElement("a");
          link.href = receipt(order.id);
          link.dataset.gearOrderStatusLink = "";
          link.textContent = "Check order status";
          message.after(link);
        }
      } catch (error) {
        if (error.retry) attemptId = undefined;
        button.disabled = false;
        message.textContent = error.message;
      }
    }, { signal });
  }

  let receiptTimer;
  let receiptPolls = 0;
  let receiptPending = false;
  let receiptSnapshot = "";
  signal.addEventListener("abort", () => clearTimeout(receiptTimer), { once: true });
  async function renderOrder(manual = false, paymentId) {
    if (receiptPending || signal.aborted) return;
    receiptPending = true;
    clearTimeout(receiptTimer);
    if (manual) receiptPolls = 0;
    if (!content.querySelector("[data-gear-receipt]")) {
      content.innerHTML = `<section class="gear-container gear-order-view">${pageHeading("Order status")}<div aria-live="polite" data-gear-receipt><p class="gear-checkout-notice">Checking your order…</p></div></section>`;
    }
    const panel = content.querySelector("[data-gear-receipt]");
    const refresh = panel.querySelector("[data-gear-refresh]");
    const reference = panel.querySelector("[data-gear-payment-reference]");
    const referenceButton = reference?.querySelector("button");
    const message = panel.querySelector("[data-gear-order-message]");
    if (refresh) refresh.disabled = true;
    if (referenceButton) referenceButton.disabled = true;
    if (manual && message) message.textContent = "Checking Razorpay…";
    try {
      const { order, paymentCheck } = await request(`/api/shop/orders/${orderId}`, paymentId ? { paymentId } : null, signal);
      if (signal.aborted) return;
      if (message) message.textContent = "";
      clearPaidItems(order);
      const snapshot = JSON.stringify([order, paymentCheck]);
      if (snapshot !== receiptSnapshot) {
        const focused = document.activeElement;
        panel.innerHTML = orderReceipt(order, paymentCheck);
        receiptSnapshot = snapshot;
        const nextRefresh = panel.querySelector("[data-gear-refresh]");
        nextRefresh?.addEventListener("click", () => renderOrder(true), { signal });
        const nextReference = panel.querySelector("[data-gear-payment-reference]");
        if (reference && nextReference) {
          nextReference.replaceWith(reference);
          if (reference.contains(focused)) focused.focus();
        } else if (nextReference) {
          nextReference.querySelector("form").addEventListener("submit", event => {
            event.preventDefault();
            renderOrder(true, event.currentTarget.elements.paymentId.value);
          }, { signal });
        }
        if (paymentId && order.status === "paid") panel.querySelector("h2")?.focus();
        else if (manual && focused === refresh) (nextRefresh || panel.querySelector("h2"))?.focus();
        const resume = panel.querySelector("[data-gear-resume]");
        if (resume) {
          const config = await request("/api/shop/config", null, signal).catch(() => null);
          if (config?.mode === order.mode && config.key && !signal.aborted) {
            resume.hidden = false;
            resume.addEventListener("click", () => openPayment(order, config.key, {}, resume, panel.querySelector("[data-gear-order-message]"), renderOrder), { signal });
          }
        }
      }
      if (order.status === "ready" && paymentCheck !== "unpaid" && receiptPolls++ < 7 && !signal.aborted) {
        receiptTimer = setTimeout(() => { if (!activePayment) renderOrder(); }, 15_000);
      }
    } catch (error) {
      if (signal.aborted) return;
      if (message) message.textContent = error.message;
      else {
        panel.innerHTML = `<div class="gear-checkout-notice"><p role="status">${escape(error.message)}</p><button type="button" class="gear-button gear-button-outline" data-gear-refresh>Retry</button></div>`;
        panel.querySelector("[data-gear-refresh]").addEventListener("click", () => renderOrder(true), { signal });
      }
    } finally {
      receiptPending = false;
      if (refresh) refresh.disabled = false;
      if (referenceButton) referenceButton.disabled = false;
    }
  }

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-gear-add], [data-gear-remove]");
    if (!button) return;
    if (button.dataset.gearAdd) add(button.dataset.gearAdd);
    else {
      const line = items[Number(button.dataset.gearRemove)];
      if (!line) return;
      items.splice(Number(button.dataset.gearRemove), 1);
      saveCart();
      renderCart();
      (content.querySelector("[data-gear-remove], .gear-empty a") || content.querySelector("h1")).focus();
      notify(`Removed ${line.name || gearProduct(line.productId).name} from your cart.`);
    }
  }, { signal });
  root.addEventListener("change", event => {
    const select = event.target;
    if (select.id === "gear-sort") select.form.requestSubmit();
    if (!select.matches("[data-gear-line]")) return;
    const index = Number(select.dataset.gearLine);
    if (!items[index]) return;
    items[index].quantity = Number(select.value);
    saveCart();
    renderCart();
    content.querySelector(`[data-gear-line="${index}"]`)?.focus();
  }, { signal });
  root.addEventListener("submit", event => {
    const form = event.target;
    if (!form.matches("[data-gear-product]")) return;
    event.preventDefault();
    const values = new FormData(form);
    if (add(form.dataset.gearProduct, Number(values.get("quantity")), values.get("size") || "", values.get("colour") || "") && event.submitter?.value === "buy") {
      location.assign(shopUrl({ view: "checkout" }));
    }
  }, { signal });
  window.addEventListener("storage", event => {
    if (event.key !== cartKey) return;
    items = readCart();
    updateCartCount();
    if (view === "cart") renderCart();
  }, { signal });

  updateCartCount();
  if (view === "cart") renderCart();
  else if (view === "checkout") renderCheckout();
  else if (view === "order") renderOrder();
  else if (view === "product") {
    content.innerHTML = productMarkup(product);
    if (product) {
      document.title = `${product.name} | TREKKING Gear`;
      mountProductQuantity(content, signal);
      mountProductPhoto(content, product, signal);
      mountProductReviews(content, product, signal);
    }
  } else content.innerHTML = catalogMarkup(params);
}

export async function mountGearOrders(root, signal) {
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
  const history = [];
  let before = "";
  function paymentControls(order) {
    if (order.status === "paid") return `<p class="mb-2"><strong>${icon("check-circle-fill")} Payment confirmed</strong>${order.paidAt ? ` · ${date.format(order.paidAt)}` : ""}</p>
      ${order.paymentId ? `<p>Payment reference: ${escape(order.paymentId)}</p>` : ""}`;
    if (order.status !== "ready") return "";
    return `<button type="button" class="btn btn-primary-navy" data-gear-confirm-payment="${escape(order.id)}">Confirm payment</button>
      <p class="admin-status my-2" role="status" data-gear-payment-message></p>`;
  }
  function deliveryControls(order) {
    if (order.status !== "paid" || order.mode !== "live" || order.paymentTest) return "";
    if (order.deliveredAt) return `<p>Delivered on ${orderDateText(order.deliveredAt)}.</p>`;
    return `<form class="d-grid gap-2 mb-3" data-gear-delivery="${escape(order.id)}">
      <label>Estimated arrival<input class="form-control" type="date" name="estimatedDelivery" value="${escape(order.estimatedDelivery || "")}"></label>
      <div class="d-flex flex-wrap gap-2">
        <button class="btn btn-outline-navy" type="submit" name="action" value="estimate">Save estimate</button>
        <button class="btn btn-primary-navy" type="submit" name="action" value="${order.shippedAt ? "deliver" : "ship"}">${order.shippedAt ? "Mark delivered" : "Mark shipped"}</button>
      </div>
      <p class="admin-status mb-0" role="status"></p>
    </form>`;
  }
  async function load() {
    const status = root.querySelector("[role=status]");
    if (status) status.textContent = "Loading shop orders…";
    try {
      const query = before ? `?${new URLSearchParams({ before })}` : "";
      const { orders, next } = await request(`/api/admin/shop-orders${query}`, null, signal);
      if (signal.aborted) return;
      root.innerHTML = `<p class="admin-status" role="status">${orders.length ? `${orders.length} orders on this page` : "No orders yet."}</p>
        <div class="admin-submissions">${orders.map(order => `<details class="admin-submission-card">
          <summary><strong>${escape(order.id)}</strong> · ${price(order.amount)} · <span data-gear-admin-payment-status>${order.status === "paid" ? "Payment confirmed" : order.status === "ready" ? "Awaiting payment" : escape(order.status)}</span>${order.paymentTest || order.mode === "test" ? " (payment test)" : ""}</summary>
          <p class="admin-status mt-2">${date.format(order.createdAt)}</p>
          <p><strong>${escape(order.delivery.name)}</strong><br>${escape(order.delivery.email)} · ${escape(order.delivery.phone)}<br>${escape(order.delivery.address)}<br>${escape(order.delivery.city)}, ${escape(order.delivery.state)} ${escape(order.delivery.pin)}</p>
          <ul>${order.lines.map(line => {
            const options = [line.colourName, line.size].filter(Boolean).map(escape).join(" · ");
            return `<li>${escape(line.name)}${options ? ` (${options})` : ""} × ${line.quantity}</li>`;
          }).join("")}</ul>
          <div data-gear-admin-payment>${paymentControls(order)}</div>
          <div data-gear-admin-delivery>${deliveryControls(order)}</div>
          </details>`).join("")}</div>
        <div class="d-flex gap-2 mt-3">${history.length ? '<button class="btn btn-outline-navy" type="button" data-gear-previous>Previous</button>' : ""}${next ? '<button class="btn btn-outline-navy" type="button" data-gear-next>Next</button>' : ""}</div>`;
      root.querySelector("[data-gear-previous]")?.addEventListener("click", () => { before = history.pop(); load(); }, { signal });
      root.querySelector("[data-gear-next]")?.addEventListener("click", () => { history.push(before); before = next; load(); }, { signal });
    } catch (error) {
      if (!signal.aborted && status) status.textContent = error.message;
    }
  }
  root.addEventListener("click", async event => {
    const button = event.target.closest("[data-gear-confirm-payment]");
    if (!button || button.disabled) return;
    const card = button.closest(".admin-submission-card");
    const message = card.querySelector("[data-gear-payment-message]");
    button.disabled = true;
    message.textContent = "Checking Razorpay…";
    try {
      const { order, paymentCheck } = await request(`/api/admin/shop-orders/${button.dataset.gearConfirmPayment}/confirm-payment`, {}, signal);
      if (signal.aborted || !card.isConnected) return;
      if (order.status === "paid") {
        card.querySelector("[data-gear-admin-payment-status]").textContent = "Payment confirmed";
        card.querySelector("[data-gear-admin-payment]").innerHTML = paymentControls(order);
        card.querySelector("[data-gear-admin-delivery]").innerHTML = deliveryControls(order);
        card.querySelector("summary").focus();
      } else {
        message.textContent = ({
          unpaid: "Razorpay hasn’t captured a payment for this order.",
          processing: "Razorpay is still processing this payment. Check again shortly.",
          checking: "Another payment check just ran. Try again in a few seconds.",
          unavailable: "Razorpay couldn’t verify this order. Check the payment in your Razorpay dashboard."
        })[paymentCheck] || "This order has no payment to confirm yet.";
      }
    } catch (error) {
      if (!signal.aborted) message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }, { signal });
  root.addEventListener("submit", async event => {
    const form = event.target.closest("[data-gear-delivery]");
    if (!form) return;
    event.preventDefault();
    const buttons = [...form.querySelectorAll("button")];
    if (buttons.some(button => button.disabled)) return;
    const status = form.querySelector("[role=status]");
    const action = event.submitter?.value || "estimate";
    const estimatedDelivery = form.elements.namedItem("estimatedDelivery").value;
    buttons.forEach(button => { button.disabled = true; });
    status.textContent = "Saving delivery update…";
    try {
      const { order } = await request(`/api/admin/shop-orders/${form.dataset.gearDelivery}`, { action, estimatedDelivery }, signal, "PATCH");
      if (signal.aborted) return;
      if (action === "estimate") status.textContent = "Estimated arrival updated.";
      else form.outerHTML = deliveryControls(order);
    } catch (error) {
      if (!signal.aborted) status.textContent = error.message;
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }, { signal });
  await load();
}
