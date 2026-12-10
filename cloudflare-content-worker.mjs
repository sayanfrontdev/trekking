import { DurableObject } from "cloudflare:workers";
import { handleAuthRequest, readCurrentUser } from "./functions/auth.mjs";
import { handleAdminAccounts } from "./functions/admin-accounts.mjs";
import { handleSupportChat } from "./functions/support-chat.mjs";
import { handleGalleryReactionAvatar, handleGalleryReactionRequest } from "./functions/gallery-reactions.mjs";
import { ADMIN_EMAIL, handleSubmissionRequest } from "./functions/submissions.mjs";
import { verifyRecaptcha } from "./functions/recaptcha.mjs";
import { handleDestinationWeather } from "./functions/destination-weather.mjs";
import { sitePromotionResponse } from "./functions/site-promotion.mjs";
import { disabledApiFeature, featureEnabled } from "./functions/site-feature-policy.mjs";
import { accountDecisionHub } from "./functions/account-decisions.mjs";
import { formatSiteSearchContext, siteSearchInstruction } from "./functions/site-search-context.mjs";
import { onRequestGet as getBookingMapConfig } from "./functions/api/booking-map-config.js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

function json(body, status = 200, cacheControl = "no-store") {
  return Response.json(body, {
    status,
    headers: { ...corsHeaders, "Cache-Control": cacheControl }
  });
}

const chatRequestsByIp = new Map();
const chatSystemPrompt = "You are the TREKKING website assistant. Answer clearly and helpfully, with a focus on Himalayan travel and the journeys on this site: Sandakphu, Darjeeling, Sikkim, Kashmir, and Himachal. Visitors can submit booking and trip enquiries; these are requests, not confirmed bookings. Payments are available only where the site explicitly offers a configured deposit. Never invent live availability, route conditions, exact current prices, booking confirmations, or discount eligibility; ask visitors to confirm those details with the trip team. Do not ask for passwords, card details, or other sensitive information.";

async function handleChatRequest(request, env) {
  if (request.method !== "POST") return json({ error: "Use POST to send a chat message." }, 405);
  if (!env.GEMINI_API_KEY) return json({ error: "The Google AI Studio chat service is not configured yet." }, 503);

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const recent = (chatRequestsByIp.get(ip) || []).filter(time => now - time < 60_000);
  if (recent.length >= 12) return json({ error: "Please wait a moment before sending another message." }, 429);
  recent.push(now);
  chatRequestsByIp.set(ip, recent);
  if (chatRequestsByIp.size > 2_000) {
    for (const [key, times] of chatRequestsByIp) {
      if (!times.some(time => now - time < 60_000)) chatRequestsByIp.delete(key);
    }
  }

  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 32_000) return json({ error: "That conversation is too long. Start a new chat." }, 413);
  let body;
  try { body = await request.json(); }
  catch { return json({ error: "The message could not be read." }, 400); }
  const captcha = await verifyRecaptcha(body?.recaptchaToken, env.RECAPTCHA_API_KEY || env.RECAPTCHA_SECRET_KEY, request);
  if (!captcha.ok) return json({ error: captcha.error }, 400);

  const messages = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
  const input = messages
    .filter(message => ["user", "assistant"].includes(message?.role) && typeof message.content === "string")
    .map(message => ({ role: message.role, content: message.content.trim().slice(0, 2_000) }))
    .filter(message => message.content);
  if (!input.length || input.at(-1).role !== "user") return json({ error: "Type a question before sending." }, 400);
  if (input.reduce((total, message) => total + message.content.length, 0) > 12_000) {
    return json({ error: "That conversation is too long. Start a new chat." }, 413);
  }

  try {
    const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const searchContext = formatSiteSearchContext(body?.siteSearch);
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: {
        "x-goog-api-key": env.GEMINI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: chatSystemPrompt + (searchContext ? "\n" + siteSearchInstruction : "") }] },
        contents: input.map((message, index) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: searchContext && index === input.length - 1
            ? [{ text: message.content }, { text: searchContext }]
            : [{ text: message.content }]
        })),
        generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
      }),
      signal: AbortSignal.timeout(45_000)
    });
    let result;
    try { result = await upstream.json(); }
    catch { return json({ error: "Google AI Studio returned an invalid response. Please try again." }, 502); }
    if (!upstream.ok) {
      const providerStatus = typeof result?.error?.status === "string" ? result.error.status : "unknown";
      console.error("Google AI Studio chat request failed:", upstream.status, providerStatus);
      if (upstream.status === 429) return json({ error: "The AI assistant has reached its current usage limit. Please try again later." }, 429);
      if ([401, 403].includes(upstream.status)) return json({ error: "Google AI Studio rejected the API key. Check that GEMINI_API_KEY is valid and has Gemini API access." }, 502);
      if (upstream.status === 404) return json({ error: "The configured Gemini model is unavailable. Please check GEMINI_MODEL in the Worker settings." }, 502);
      return json({ error: "Google AI Studio could not answer just now. Please try again in a moment." }, 502);
    }
    const answer = Array.isArray(result?.candidates?.[0]?.content?.parts)
      ? result.candidates[0].content.parts.map(part => typeof part.text === "string" ? part.text : "").join("").trim()
      : "";
    if (!answer) {
      return json({ error: "Google AI Studio didn't return a reply. Please try asking another way." }, 502);
    }
    return json({ answer });
  } catch (error) {
    console.error("Google AI Studio chat request failed:", error?.name || "Error");
    return json({ error: "The assistant is temporarily unavailable. Please try again in a moment." }, 502);
  }
}

function restrictedAdminPage(status) {
  const needsSignIn = status === 401;
  const message = needsSignIn
    ? "Sign in with the authorized Google account to continue."
    : `Choose <strong>${ADMIN_EMAIL}</strong> to continue to the admin dashboard.`;
  const action = needsSignIn ? "Sign in with Google" : "Choose a different Google account";
  return `<!doctype html>
<html lang="en" data-theme="light">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Admin access restricted | TREKKING</title>
    <script>
      let theme;
      try { theme = localStorage.getItem("trekking-theme"); } catch {}
      if (theme === "light" || theme === "dark") {
        document.documentElement.dataset.theme = theme;
      } else {
        const systemTheme = matchMedia("(prefers-color-scheme: dark)");
        const applySystemTheme = () => document.documentElement.dataset.theme = systemTheme.matches ? "dark" : "light";
        applySystemTheme();
        systemTheme.addEventListener("change", applySystemTheme);
      }
    </script>
    <link rel="icon" type="image/svg+xml" href="/images/favicon.svg">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&amp;family=Manrope:wght@400;500;600;700;800&amp;display=swap">
    <link rel="stylesheet" href="/styles.css">
  </head>
  <body>
    <main class="admin-access-page">
      <section class="content-panel admin-access-card" aria-labelledby="admin-access-title">
        <div class="admin-access-copy">
          <img class="admin-access-logo" src="/images/logo.svg" alt="TREKKING" width="154" height="41">
          <h1 id="admin-access-title">Admin access restricted</h1>
          <p>${message}</p>
          <div class="admin-access-actions">
            <a class="btn-primary-navy" href="/auth/google?return_to=%2Fadmin">${action}</a>
            <a class="admin-access-return" href="/">Return to the site</a>
          </div>
        </div>
        <img class="admin-access-photo" src="/images/sandakphu-ridge.jpg" alt="">
      </section>
    </main>
  </body>
</html>`;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    const url = new URL(request.url);
    if (disabledApiFeature(url, request.method)) return json({ error: "This feature is currently turned off." }, 404);
    if (url.pathname === "/api/booking-map-config" && request.method === "GET") return getBookingMapConfig({ env });
    if (url.pathname === "/api/destination-weather") return handleDestinationWeather(request.method, url);
    if (["/api/site-promotion", "/api/admin/site-promotion"].includes(url.pathname)) {
      const admin = url.pathname.startsWith("/api/admin/");
      if (admin) {
        if (request.method !== "GET" && request.headers.get("Origin") !== url.origin) {
          return json({ error: "This request could not be verified." }, 403);
        }
        const user = await readCurrentUser(request, env);
        if (!user || user.email.toLowerCase() !== ADMIN_EMAIL || !user.providerVerified) {
          return json({ error: "Admin access is required." }, user ? 403 : 401);
        }
      }
      return sitePromotionResponse(request.method, admin, {
        async read() {
          const row = await env.DB.prepare("SELECT content_json, published FROM site_promotion WHERE id = 1").first();
          return row ? { ...JSON.parse(row.content_json), published: row.published === 1 } : null;
        },
        publish(promotion) {
          return env.DB.prepare(`INSERT INTO site_promotion (id, content_json, published) VALUES (1, ?, 1)
            ON CONFLICT(id) DO UPDATE SET content_json = excluded.content_json, published = 1`)
            .bind(JSON.stringify(promotion)).run();
        },
        unpublish() {
          return env.DB.prepare("UPDATE site_promotion SET published = 0 WHERE id = 1").run();
        },
        async readBody() {
          if (Number(request.headers.get("Content-Length")) > 4096) throw new Error("Banner update too large");
          const body = await request.text();
          if (body.length > 4096) throw new Error("Banner update too large");
          return JSON.parse(body);
        }
      }, featureEnabled("AI_OFFER_THEMES") && featureEnabled("OFFER_ANIMATIONS") ? env : {});
    }
    if (url.pathname === "/api/destination-hotels") {
      if (request.method !== "GET") return json({ error: "Use GET to read hotel listings." }, 405);
      const destination = url.searchParams.get("destination") || "";
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(destination) || destination.length > 80) {
        return json({ error: "A valid destination is required." }, 400);
      }
      try {
        const { results } = await env.DB.prepare(
          `SELECT name, address, phone, phone_label AS phoneLabel, source_url AS sourceUrl,
                  image_url AS imageUrl, image_source_url AS imageSourceUrl
           FROM destination_hotels WHERE destination_slug = ?
           ORDER BY sort_order, hotel_slug`
        ).bind(destination).all();
        return json({ hotels: results }, 200, "public, max-age=300");
      } catch (error) {
        console.error("Destination hotel lookup failed:", error?.name);
        return json({ error: "Hotel listings could not be loaded." }, 503);
      }
    }
    if (url.pathname === "/api/gallery-reactions") return handleGalleryReactionRequest(request, env, url);
    if (url.pathname === "/api/gallery-reactions/avatar") return handleGalleryReactionAvatar(request, env, url);
    const authResponse = await handleAuthRequest(request, env);
    if (authResponse) return authResponse;
    const accountResponse = await handleAdminAccounts(request, env);
    if (accountResponse) return accountResponse;
    const supportResponse = await handleSupportChat(request, env, ctx);
    if (supportResponse) return supportResponse;
    const submissionResponse = await handleSubmissionRequest(request, env, ctx);
    if (submissionResponse) return submissionResponse;

    if (url.pathname === "/api/site-pages" && request.method === "GET") {
      const pageKey = url.searchParams.get("key");
      if (pageKey) {
        if (!/^[a-z0-9/-]{1,80}$/.test(pageKey)) return json({ error: "Invalid page key." }, 400);
        try {
          const row = await env.DB.prepare("SELECT content_html, updated_at FROM site_pages WHERE page_key = ?")
            .bind(pageKey).first();
          return row
            ? json({ page: { key: pageKey, html: row.content_html, updatedAt: row.updated_at } }, 200, "no-store")
            : json({ error: "No saved page content." }, 404, "no-store");
        } catch { return json({ error: "Page content is unavailable." }, 503); }
      }
      const admin = await readCurrentUser(request, env);
      if (!admin || admin.email.toLowerCase() !== ADMIN_EMAIL || !admin.providerVerified) return json({ error: "Admin access is required." }, admin ? 403 : 401);
      try {
        const result = await env.DB.prepare("SELECT page_key, updated_at FROM site_pages ORDER BY page_key").all();
        return json({ pages: result.results || [] });
      } catch { return json({ error: "Page content is unavailable." }, 503); }
    }
    if (url.pathname === "/api/admin/site-pages" && request.method === "PUT") {
      if (!request.headers.get("Origin") || !sameOriginForWebSocket(request)) return json({ error: "This request could not be verified." }, 403);
      const admin = await readCurrentUser(request, env);
      if (!admin || admin.email.toLowerCase() !== ADMIN_EMAIL || !admin.providerVerified) return json({ error: "Admin access is required." }, admin ? 403 : 401);
      const declaredLength = Number(request.headers.get("Content-Length") || 0);
      if (declaredLength > 8_000_000) return json({ error: "The page update is too large." }, 413);
      let body;
      try {
        const rawBody = await request.text();
        if (rawBody.length > 8_000_000) return json({ error: "The page update is too large." }, 413);
        body = JSON.parse(rawBody);
      } catch { return json({ error: "The page update could not be read." }, 400); }
      if (!Array.isArray(body?.pages) || !body.pages.length || body.pages.length > 50) return json({ error: "Choose one or more pages to save." }, 400);
      const seen = new Set();
      for (const page of body.pages) {
        if (typeof page?.key !== "string" || !/^[a-z0-9/-]{1,80}$/.test(page.key) || seen.has(page.key)) return json({ error: "A page key is invalid or duplicated." }, 400);
        seen.add(page.key);
        if (typeof page.html !== "string" || !page.html.trim() || page.html.length > 1_000_000) return json({ error: `Page ${page.key} must contain HTML under 1 MB.` }, 400);
        if (/<\s*script\b|\son[a-z]+\s*=|javascript\s*:/i.test(page.html)) return json({ error: `Page ${page.key} contains unsupported script or event-handler markup.` }, 400);
      }
      const updatedAt = new Date().toISOString();
      try {
        const statements = body.pages.map(page => env.DB.prepare(
          "INSERT INTO site_pages (page_key, content_html, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(page_key) DO UPDATE SET content_html = excluded.content_html, updated_at = excluded.updated_at, updated_by = excluded.updated_by"
        ).bind(page.key, page.html, updatedAt, admin.email.toLowerCase()));
        await env.DB.batch(statements);
        return json({ saved: body.pages.length, updatedAt });
      } catch { return json({ error: "Page content could not be saved. Apply database migration 0013 first." }, 503); }
    }
    if (url.pathname === "/api/admin/site-pages" && request.method !== "GET") return json({ error: "Use PUT to save page content." }, 405);
    if (url.pathname === "/api/chat") return handleChatRequest(request, env);

    if (url.pathname === "/api/account/decision-events") {
      if (request.method !== "GET") return json({ error: "Use GET to connect to request updates." }, 405);
      if (request.headers.get("Origin") !== url.origin) return json({ error: "This request could not be verified." }, 403);
      if (!env.SUBMISSION_HUB || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
        return json({ error: "Live request updates are unavailable." }, 426);
      }
      const user = await readCurrentUser(request, env);
      if (!user) return json({ error: "Sign in to receive request updates." }, 401);
      return accountDecisionHub(env, user.id).fetch(new Request("https://submission-hub/connect", request));
    }
    if (request.method === "GET" && url.pathname === "/api/admin/events" && request.headers.get("Upgrade")?.toLowerCase() === "websocket") {
      if (!sameOriginForWebSocket(request)) return json({ error: "This request could not be verified." }, 403);
      const admin = await readCurrentUser(request, env);
      if (!admin || admin.email.toLowerCase() !== ADMIN_EMAIL || !admin.providerVerified) {
        return json({ error: "Admin access is required." }, admin ? 403 : 401);
      }
      const id = env.SUBMISSION_HUB.idFromName("admin-submissions");
      return env.SUBMISSION_HUB.get(id).fetch(request);
    }
    if (env.ASSETS && ["GET", "HEAD"].includes(request.method) && ["/admin.html", "/admin", "/admin/"].includes(url.pathname)) {
      if (!featureEnabled("ADMIN_PANEL") || !featureEnabled("ACCOUNTS")) {
        return new Response(request.method === "HEAD" ? null : "Site administration is currently turned off.", { status: 404 });
      }
      const user = await readCurrentUser(request, env);
      const status = !user ? 401 : user.email.toLowerCase() !== ADMIN_EMAIL || !user.providerVerified ? 403 : 200;
      if (status !== 200) {
        return new Response(request.method === "HEAD" ? null : restrictedAdminPage(status), {
          status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" }
        });
      }
      const adminPageUrl = new URL(request.url);
      adminPageUrl.pathname = "/admin";
      const adminPageResponse = await env.ASSETS.fetch(new Request(adminPageUrl, request));
      const privateHeaders = new Headers(adminPageResponse.headers);
      privateHeaders.set("Cache-Control", "private, no-store");
      return new Response(adminPageResponse.body, {
        status: adminPageResponse.status,
        statusText: adminPageResponse.statusText,
        headers: privateHeaders
      });
    }
    if (url.pathname === "/api/site-content") {
      if (request.method !== "GET") return json({ error: "Use GET to read site content." }, 405);
      try {
        const row = await env.DB.prepare(
          "SELECT content_json, updated_at FROM site_content WHERE id = 'public'"
        ).first();
        if (!row) return json({ error: "Site content has not been seeded yet." }, 404);
        const media = await env.DB.prepare("SELECT asset_key FROM site_assets GROUP BY asset_key").all();
        const assets = Object.fromEntries((media.results || []).map(({ asset_key }) => [
          `images/${asset_key}`,
          `${url.origin}/api/site-assets/${encodeURIComponent(asset_key)}`
        ]));
        return json(
          { content: { ...JSON.parse(row.content_json), assets, updatedAt: row.updated_at } },
          200,
          "public, max-age=60, stale-while-revalidate=300"
        );
      } catch {
        return json({ error: "Site content could not be loaded." }, 503);
      }
    }

    const mediaMatch = /^\/api\/site-assets\/([^/]+)$/.exec(url.pathname);
    if (mediaMatch && request.method === "GET") {
      try {
        const assetKey = decodeURIComponent(mediaMatch[1]);
        const result = await env.DB.prepare(
          "SELECT mime_type, data FROM site_assets WHERE asset_key = ? ORDER BY chunk_index"
        ).bind(assetKey).all();
        const rows = result.results || [];
        if (!rows.length) return new Response("Asset not found", { status: 404, headers: corsHeaders });
        const chunks = rows.map(({ data }) => {
          if (data instanceof ArrayBuffer) return new Uint8Array(data);
          if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
          if (Array.isArray(data)) return Uint8Array.from(data);
          throw new TypeError(`Unsupported D1 BLOB result: ${Object.prototype.toString.call(data)}`);
        });
        const body = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
        let offset = 0;
        for (const chunk of chunks) {
          body.set(chunk, offset);
          offset += chunk.byteLength;
        }
        return new Response(body, {
          headers: {
            ...corsHeaders,
            "Content-Type": rows[0].mime_type,
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff"
          }
        });
      } catch (error) {
        console.error("D1 media response failed", error);
        return new Response("Asset could not be loaded", { status: 503, headers: corsHeaders });
      }
    }

    if (url.pathname.startsWith("/api/")) return json({ error: "This service is unavailable." }, 404, "no-store");
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not found", { status: 404 });
  }
};

function sameOriginForWebSocket(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export class AdminSubmissionHub extends DurableObject {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/broadcast-support" && request.method === "POST") {
      const member = await request.text();
      const message = JSON.stringify({ type: "support_changed" });
      for (const tag of ["admin", `member:${member}`]) {
        for (const socket of this.ctx.getWebSockets(tag)) {
          try { socket.send(message); } catch { socket.close(1011, "Notification failed"); }
        }
      }
      return new Response(null, { status: 204 });
    }
    if (["/broadcast", "/broadcast-decisions"].includes(url.pathname) && request.method === "POST") {
      const type = url.pathname === "/broadcast-decisions" ? "decisions_changed" : "submissions_changed";
      const message = JSON.stringify({ type, at: Date.now() });
      let delivered = 0;
      for (const socket of this.ctx.getWebSockets()) {
        try { socket.send(message); delivered += 1; } catch { socket.close(1011, "Notification failed"); }
      }
      return Response.json({ delivered });
    }
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("WebSocket upgrade required", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const tag = url.pathname === "/connect" && url.searchParams.get("tag");
    if (tag) this.ctx.acceptWebSocket(server, [tag]);
    else this.ctx.acceptWebSocket(server);
    server.send(JSON.stringify({ type: "connected" }));
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage() {
    // Sockets carry update notifications. Messages and files are sent with authenticated HTTP requests.
  }
}
