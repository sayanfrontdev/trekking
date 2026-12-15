import { calculateGearCart, gearPaymentTestCart, gearPaymentTestProduct } from "../shop-catalog.js";
import { rateLimitReached, readCurrentUser } from "./auth.mjs";
import { contactEmail, readBody, readRequestJson, sameOrigin } from "./request-input.mjs";
import { shopReviews } from "./shop-reviews.mjs";

const encoder = new TextEncoder();
const orderIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const providerOrderPattern = /^order_[A-Za-z0-9]{8,40}$/;
const paymentIdPattern = /^pay_[A-Za-z0-9]{8,40}$/;
const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

function settings(env) {
  const key = env.SHOP_RAZORPAY_KEY_ID?.trim();
  const secret = env.SHOP_RAZORPAY_KEY_SECRET?.trim();
  if (!secret || !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(key || "")) return null;
  const mode = key.startsWith("rzp_live_") ? "live" : "test";
  if (mode === "live" && (env.SHOP_LIVE_CHECKOUT !== "true" || !env.SHOP_RAZORPAY_WEBHOOK_SECRET)) return null;
  return { key, secret, mode };
}

function deliveryDetails(input) {
  const field = (name, max) => typeof input?.[name] === "string"
    ? input[name].trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max + 1) : "";
  const name = field("name", 100);
  const email = contactEmail(input?.email);
  const phone = field("phone", 20).replace(/[-\s()]/g, "");
  const address = field("address", 200);
  const city = field("city", 80);
  const state = field("state", 80);
  const pin = field("pin", 6);
  if (name.length < 2 || name.length > 100 || !email || !/^(?:\+91)?[6-9]\d{9}$/.test(phone) ||
      address.length < 8 || address.length > 200 || city.length < 2 || city.length > 80 ||
      state.length < 2 || state.length > 80 || !/^[1-9]\d{5}$/.test(pin)) {
    throw new Error("Enter a valid name, email address, Indian mobile number, and delivery address.");
  }
  return { name, email, phone, address, city, state, pin, country: "India" };
}

async function providerRequest(config, path, body) {
  const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Basic ${btoa(`${config.key}:${config.secret}`)}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    const description = result?.error?.description;
    const authenticationFailed = response.status === 401 ||
      (response.status === 400 && typeof description === "string" &&
        /authentication failed|(?:key|secret).{0,30}(?:invalid|expired)|invalid (?:api )?(?:key|secret)/i.test(description));
    const reason = authenticationFailed ? "razorpay_authentication_failed" : "razorpay_request_failed";
    console.error("Razorpay request failed", { mode: config.mode, status: response.status, reason });
    throw Object.assign(new Error(reason), { status: response.status });
  }
  return response.json();
}

const getOrder = (env, id) => env.DB.prepare("SELECT * FROM shop_orders WHERE id = ?").bind(id).first();
const isPaymentTest = row => JSON.parse(row.lines_json).some(line => line.productId === gearPaymentTestProduct);
const publicOrder = row => ({
  id: row.id, status: row.status, mode: row.mode, amount: row.total, currency: "INR", providerOrderId: row.provider_order_id,
  paymentTest: isPaymentTest(row), createdAt: row.created_at, paidAt: row.paid_at, subtotal: row.subtotal, shipping: row.shipping,
  items: JSON.parse(row.lines_json).map(({ productId, name, size, quantity, price, colour, colourName }) => ({ productId, name, size, quantity, price, colour, colourName })),
  shippedAt: row.shipped_at ?? null, deliveredAt: row.delivered_at ?? null, estimatedDelivery: row.estimated_delivery ?? null
});

const paymentTestUnavailable = () => json({ error: "The ₹1 payment test requires live Razorpay checkout." }, 503);

async function createOrder(request, env) {
  const config = settings(env);
  if (!config) return json({ error: "Online checkout is currently unavailable." }, 503);
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  if (await rateLimitReached(env, `shop-order:${ip}`, 60_000, 12)) return json({ error: "Please wait before starting another checkout." }, 429);

  let input, id, cart, delivery;
  try {
    input = await readRequestJson(request);
    id = input.id;
    if (!orderIdPattern.test(id)) throw new Error("Start checkout again from your cart.");
    cart = input.paymentTest === true ? gearPaymentTestCart : calculateGearCart(input.items);
    if (!cart.lines.length) throw new Error("Add at least one item to your cart.");
    delivery = deliveryDetails(input.delivery);
  } catch (error) {
    return json({ error: error.message || "Check your cart and delivery details." }, 400);
  }
  if (input.paymentTest === true && config.mode !== "live") return paymentTestUnavailable();

  const lines = JSON.stringify([...cart.lines].sort((a, b) => a.productId.localeCompare(b.productId) ||
    a.size.localeCompare(b.size) || (a.colour || "").localeCompare(b.colour || "")));
  const shipping = JSON.stringify(delivery);
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(JSON.stringify([lines, shipping, cart.total, config.mode])));
  const hash = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
  const inserted = await env.DB.prepare(`INSERT INTO shop_orders
    (id, request_hash, lines_json, delivery_json, subtotal, shipping, total, mode, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'creating', ?) ON CONFLICT(id) DO NOTHING RETURNING id`)
    .bind(id, hash, lines, shipping, cart.subtotal, cart.shipping, cart.total, config.mode, Date.now()).first();
  if (!inserted) {
    const existing = await getOrder(env, id);
    if (!existing || existing.request_hash !== hash) return json({ error: "Your cart or delivery details changed. Start a new checkout." }, 409);
    if (existing.status === "creating") return json({ error: "Checkout is still starting. Wait a moment and try again." }, 409);
    if (existing.status === "creation_failed") return json({ error: "Checkout could not start. Please try again.", retry: true }, 502);
    return json({ order: publicOrder(existing), key: config.key });
  }

  try {
    const providerOrder = { amount: cart.total, currency: "INR", receipt: id };
    if (input.paymentTest === true) providerOrder.notes = { purpose: "TREKKING payment test - no shipment" };
    const provider = await providerRequest(config, "orders", providerOrder);
    if (!providerOrderPattern.test(provider.id) || provider.amount !== cart.total || provider.currency !== "INR") throw new Error("invalid_provider_order");
    await env.DB.prepare("UPDATE shop_orders SET provider_order_id = ?, status = 'ready' WHERE id = ? AND status = 'creating'")
      .bind(provider.id, id).run();
    return json({ order: publicOrder(await getOrder(env, id)), key: config.key }, 201);
  } catch (error) {
    await env.DB.prepare("UPDATE shop_orders SET status = 'creation_failed' WHERE id = ? AND status = 'creating'").bind(id).run();
    if (error.message === "razorpay_authentication_failed") {
      return json({ error: "Razorpay rejected the shop’s payment credentials. Your cart is saved. Contact TREKKING for help.", retry: true, code: "payment_setup_error" }, 503);
    }
    if (error.message !== "razorpay_request_failed") {
      console.error("Shop order could not be created", { mode: config.mode, error: error.name, invalidProviderOrder: error.message === "invalid_provider_order" });
    }
    return json({ error: "The payment provider could not start checkout. Please try again.", retry: true }, 502);
  }
}

async function validSignature(secret, signature, bytes) {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const expected = Uint8Array.from(signature.match(/../g), pair => parseInt(pair, 16));
  return crypto.subtle.verify("HMAC", key, expected, bytes);
}

async function recordCapture(env, row, payment) {
  if (!matchesOrder(row, payment) || payment.status !== "captured" || payment.amount_refunded > 0) return false;
  await env.DB.prepare(`UPDATE shop_orders SET status = 'paid', payment_id = ?, paid_at = ?
    WHERE id = ? AND status = 'ready'`).bind(payment.id, Date.now(), row.id).run();
  return true;
}

function matchesOrder(row, payment) {
  return payment?.order_id === row.provider_order_id && paymentIdPattern.test(payment?.id) &&
    payment.amount === row.total && payment.currency === "INR";
}

const paymentInProgress = payment => ["created", "authorized"].includes(payment.status);
const rememberPayment = (env, row, paymentId) => env.DB.prepare(
  "UPDATE shop_orders SET payment_id = ? WHERE id = ? AND status = 'ready'"
).bind(paymentId, row.id).run();

function reportPayment(order, paymentCheck, includePaymentReference = false) {
  return json({
    order: { ...publicOrder(order), ...(includePaymentReference ? { paymentId: order.payment_id } : {}) },
    paymentCheck: order.status === "ready" ? paymentCheck : undefined
  });
}

async function orderStatus(env, id, includePaymentReference = false) {
  const row = await getOrder(env, id);
  if (!row) return json({ error: "Order not found." }, 404);
  const report = (current, paymentCheck) => reportPayment(current, paymentCheck, includePaymentReference);
  if (row.status !== "ready") return report(row);
  const config = settings(env);
  if (!config || config.mode !== row.mode || !providerOrderPattern.test(row.provider_order_id)) {
    return report(row, "unavailable");
  }
  const now = Date.now();
  const claimed = await env.DB.prepare(`UPDATE shop_orders SET payment_checked_at = ?
    WHERE id = ? AND status = 'ready' AND (payment_checked_at IS NULL OR payment_checked_at <= ?) RETURNING id`)
    .bind(now, id, now - 10_000).first();
  if (!claimed) return report(await getOrder(env, id), "checking");
  try {
    const attempts = await providerRequest(config, `orders/${row.provider_order_id}/payments`).catch(() => null);
    const items = Array.isArray(attempts?.items) ? attempts.items : null;
    const payments = items?.filter(payment => matchesOrder(row, payment)) ?? [];
    const captured = payments.find(payment => payment.status === "captured" && !(payment.amount_refunded > 0));
    if (captured && await recordCapture(env, row, captured)) return report(await getOrder(env, id));

    if (row.payment_id) {
      const payment = await providerRequest(config, `payments/${row.payment_id}`);
      if (payment?.id !== row.payment_id || !matchesOrder(row, payment)) return report(await getOrder(env, id), "unavailable");
      if (await recordCapture(env, row, payment)) return report(await getOrder(env, id));
      if (paymentInProgress(payment)) return report(await getOrder(env, id), "processing");
      if (payment.status !== "failed") return report(await getOrder(env, id), "unavailable");
    }
    if (payments.some(paymentInProgress)) return report(await getOrder(env, id), "processing");
    if (!items || payments.length !== items.length || !payments.every(payment => payment.status === "failed")) {
      return report(await getOrder(env, id), "unavailable");
    }

    const provider = await providerRequest(config, `orders/${row.provider_order_id}`);
    if (provider?.id !== row.provider_order_id || provider.amount !== row.total || provider.currency !== "INR") {
      return report(await getOrder(env, id), "unavailable");
    }
    const retryable = ["created", "attempted"].includes(provider.status) && provider.amount_paid === 0 &&
      provider.attempts === payments.length;
    return report(await getOrder(env, id), retryable ? "unpaid" : "processing");
  } catch {
    return report(await getOrder(env, id), "unavailable");
  }
}

async function checkPaymentReference(request, env, id) {
  let input;
  try { input = await readRequestJson(request, 512); }
  catch { return json({ error: "Enter a Razorpay payment ID." }, 400); }
  if (typeof input.paymentId !== "string" || !paymentIdPattern.test(input.paymentId)) {
    return json({ error: "Enter a Razorpay payment ID beginning with pay_." }, 400);
  }
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  if (await rateLimitReached(env, `shop-payment-reference:${ip}`, 60_000, 8)) {
    return json({ error: "Please wait a minute before checking another payment ID." }, 429);
  }
  const row = await getOrder(env, id);
  if (!row) return json({ error: "Order not found." }, 404);
  if (row.status !== "ready") return reportPayment(row);
  const config = settings(env);
  if (!config || config.mode !== row.mode) return reportPayment(row, "unavailable");
  const payment = await providerRequest(config, `payments/${input.paymentId}`).catch(error => {
    if (error.message === "razorpay_request_failed" && [400, 404].includes(error.status)) return null;
    throw error;
  });
  if (payment?.id !== input.paymentId || !matchesOrder(row, payment)) {
    return json({ error: "Razorpay couldn’t verify that payment ID for this order. Check the ID on your receipt." }, 422);
  }
  if (await recordCapture(env, row, payment)) return reportPayment(await getOrder(env, id));
  if (paymentInProgress(payment)) {
    await rememberPayment(env, row, payment.id);
    return reportPayment(await getOrder(env, id), "processing");
  }
  return json({ error: "Razorpay shows that this payment hasn’t been captured. If you were charged, contact order support." }, 422);
}

async function verifyPayment(request, env) {
  const config = settings(env);
  if (!config) return json({ error: "Payment verification is temporarily unavailable." }, 503);
  let input;
  try { input = await readRequestJson(request, 2048); }
  catch { return json({ error: "The payment response could not be read." }, 400); }
  if (!orderIdPattern.test(input.id) || !paymentIdPattern.test(input.paymentId)) return json({ error: "The payment response is incomplete." }, 400);
  const row = await getOrder(env, input.id);
  if (!row || !row.provider_order_id || row.mode !== config.mode) return json({ error: "Order not found." }, 404);
  if (!await validSignature(config.secret, input.signature, encoder.encode(`${row.provider_order_id}|${input.paymentId}`))) {
    return json({ error: "The payment signature could not be verified." }, 400);
  }
  if (row.status === "paid") return json({ order: publicOrder(row) });
  await rememberPayment(env, row, input.paymentId);
  const payment = await providerRequest(config, `payments/${input.paymentId}`);
  if (payment.id === input.paymentId) await recordCapture(env, row, payment);
  return json({ order: publicOrder(await getOrder(env, row.id)) });
}

async function webhook(request, env) {
  const secret = env.SHOP_RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return json({ error: "Webhook is unavailable." }, 503);
  let bytes;
  try { bytes = await (await readBody(request, 96_000)).arrayBuffer(); }
  catch { return json({ error: "Webhook body could not be read." }, 400); }
  if (!await validSignature(secret, request.headers.get("X-Razorpay-Signature"), bytes)) return json({ error: "Invalid webhook signature." }, 401);
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { return json({ error: "Invalid webhook payload." }, 400); }
  if (!["payment.captured", "order.paid"].includes(data?.event)) return json({ received: true });
  const payment = data.payload?.payment?.entity;
  if (!providerOrderPattern.test(payment?.order_id)) return json({ error: "Invalid payment order." }, 400);
  const row = await env.DB.prepare("SELECT * FROM shop_orders WHERE provider_order_id = ?").bind(payment.order_id).first();
  if (row) await recordCapture(env, row, payment);
  return json({ received: true });
}

async function adminOrders(request, env, url) {
  const user = await readCurrentUser(request, env);
  if (!user?.isAdmin) return json({ error: "Admin access is required." }, user ? 403 : 401);
  const before = url.searchParams.get("before");
  const cursor = before?.match(/^(\d{1,15}):([0-9a-f-]{36})$/);
  if (before && !cursor) return json({ error: "Invalid page cursor." }, 400);
  const recent = cursor
    ? env.DB.prepare("SELECT * FROM shop_orders WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 31")
      .bind(Number(cursor[1]), cursor[2])
    : env.DB.prepare("SELECT * FROM shop_orders ORDER BY created_at DESC, id DESC LIMIT 31");
  const { results } = await recent.all();
  const rows = results.slice(0, 30);
  const last = rows.at(-1);
  return json({ orders: rows.map(row => ({
    ...publicOrder(row), paymentId: row.payment_id,
    lines: JSON.parse(row.lines_json), delivery: JSON.parse(row.delivery_json)
  })), next: results.length > 30 ? `${last.created_at}:${last.id}` : null });
}

async function updateDelivery(request, env, id) {
  const user = await readCurrentUser(request, env);
  if (!user?.isAdmin) return json({ error: "Admin access is required." }, user ? 403 : 401);
  const row = await getOrder(env, id);
  if (!row) return json({ error: "Order not found." }, 404);
  if (row.status !== "paid" || row.mode !== "live" || isPaymentTest(row)) {
    return json({ error: "Delivery updates are available for paid gear orders." }, 409);
  }
  let input;
  try { input = await readRequestJson(request, 1024); }
  catch { return json({ error: "The delivery update could not be read." }, 400); }
  const { action, estimatedDelivery } = input;
  if (!["estimate", "ship", "deliver"].includes(action) || typeof estimatedDelivery !== "string") {
    return json({ error: "Choose a delivery update and enter a valid arrival date." }, 400);
  }
  if (estimatedDelivery) {
    const date = new Date(estimatedDelivery);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(estimatedDelivery) ||
        !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== estimatedDelivery) {
      return json({ error: "Enter a valid estimated arrival date." }, 400);
    }
  }
  const now = Date.now();
  const updated = await env.DB.prepare(`UPDATE shop_orders SET
      estimated_delivery = CASE WHEN ? = 'deliver' THEN estimated_delivery ELSE ? END,
      shipped_at = CASE WHEN ? = 'ship' THEN COALESCE(shipped_at, ?) ELSE shipped_at END,
      delivered_at = CASE WHEN ? = 'deliver' THEN COALESCE(delivered_at, ?) ELSE delivered_at END
    WHERE id = ? AND status = 'paid' AND (delivered_at IS NULL OR ? = 'deliver')
      AND (? <> 'deliver' OR shipped_at IS NOT NULL)
    RETURNING *`).bind(action, estimatedDelivery || null, action, now, action, now, id, action, action).first();
  return updated ? json({ order: publicOrder(updated) }) : json({ error: "Mark the order as shipped before marking it delivered. Refresh to see the latest status." }, 409);
}

export async function handleShopRequest(request, env, url) {
  const path = url.pathname;
  const confirmOrderId = /^\/api\/admin\/shop-orders\/([0-9a-f-]{36})\/confirm-payment$/.exec(path)?.[1];
  const adminOrderId = /^\/api\/admin\/shop-orders\/([0-9a-f-]{36})$/.exec(path)?.[1];
  if (!path.startsWith("/api/shop/") && path !== "/api/admin/shop-orders" && !adminOrderId && !confirmOrderId) return null;
  try {
    if (path === "/api/shop/config" && request.method === "GET") {
      const config = settings(env);
      if (url.searchParams.get("payment-test") === "1" && config?.mode !== "live") return paymentTestUnavailable();
      return json(config ? { mode: config.mode, key: config.key } : { mode: "unavailable" });
    }
    if (path === "/api/shop/webhook" && request.method === "POST") return await webhook(request, env);
    if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
    const reviewProductId = /^\/api\/shop\/products\/([a-z0-9-]+)\/reviews$/.exec(path)?.[1];
    if (reviewProductId) return await shopReviews(request, env, url, reviewProductId);
    if (path === "/api/shop/orders" && request.method === "POST") return await createOrder(request, env);
    if (path === "/api/shop/verify" && request.method === "POST") return await verifyPayment(request, env);
    if (path === "/api/admin/shop-orders" && request.method === "GET") return await adminOrders(request, env, url);
    if (confirmOrderId && request.method === "POST") {
      const user = await readCurrentUser(request, env);
      if (!user?.isAdmin) return json({ error: "Admin access is required." }, user ? 403 : 401);
      return await orderStatus(env, confirmOrderId, true);
    }
    if (adminOrderId && request.method === "PATCH") return await updateDelivery(request, env, adminOrderId);
    const id = /^\/api\/shop\/orders\/([0-9a-f-]{36})$/.exec(path)?.[1];
    if (id && request.method === "GET") return await orderStatus(env, id);
    if (id && request.method === "POST") return await checkPaymentReference(request, env, id);
    return json({ error: "Shop route not found." }, 404);
  } catch (error) {
    console.error("Shop request failed", error.name);
    return json({ error: "The shop service is temporarily unavailable. If you already paid, check your order status before trying again." }, 503);
  }
}
