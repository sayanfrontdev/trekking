import { profileImageResponse, rateLimitReached, readCurrentUser } from "./auth.mjs";
import { googleAvatarUrl } from "./oauth-identity.mjs";
import { readRequestJson, RequestBodyTooLarge, sameOrigin } from "./request-input.mjs";

const actions = new Set(["copy", "context_menu", "image_drag", "text_drag", "view_source", "devtools"]);
const retentionMs = 30 * 24 * 60 * 60 * 1000;
const headers = { "Cache-Control": "no-store" };
const json = (body, status = 200) => Response.json(body, { status, headers });
const noContent = () => new Response(null, { status: 204, headers });

export async function siteActivityResponse(request, env, admin) {
  try {
    if (admin) {
      if (request.method !== "GET") return json({ error: "Use GET to read site activity." }, 405);
      const user = await readCurrentUser(request, env);
      if (!user?.isAdmin) return json({ error: "Admin access is required." }, user ? 403 : 401);
      const url = new URL(request.url);
      const cutoff = Date.now() - retentionMs;
      if (url.pathname === "/api/admin/site-activity/avatar") {
        const member = url.searchParams.get("member") || "";
        if (!/^[a-z0-9-]{1,100}$/i.test(member)) return profileImageResponse(null);
        const photo = await env.DB.prepare(`
          SELECT i.mime_type, i.data FROM auth_profile_images i
          WHERE i.user_id = ? AND EXISTS (
            SELECT 1 FROM site_activity a WHERE a.user_id = i.user_id AND a.created_at >= ?
          )
        `).bind(member, cutoff).first();
        return profileImageResponse(photo, "private, no-store");
      }
      const limit = url.searchParams.get("latest") === "1" ? 1 : 50;
      const { results } = await env.DB.prepare(`
        SELECT a.id, a.action, a.path, a.created_at AS createdAt, u.name, u.email, u.id AS userId,
          u.avatar_url AS providerAvatar, i.updated_at AS profileImageUpdatedAt
        FROM site_activity a LEFT JOIN auth_users u ON u.id = a.user_id
        LEFT JOIN auth_profile_images i ON i.user_id = u.id
        WHERE a.created_at >= ? ORDER BY a.id DESC LIMIT ?
      `).bind(cutoff, limit).all();
      return json({ events: results.map(({ userId, providerAvatar, profileImageUpdatedAt, ...event }) => ({
        ...event,
        avatarUrl: profileImageUpdatedAt
          ? `/api/admin/site-activity/avatar?${new URLSearchParams({ member: userId, v: profileImageUpdatedAt })}`
          : googleAvatarUrl(providerAvatar) || null
      })) });
    }

    if (request.method !== "POST") return json({ error: "Use POST to record site activity." }, 405);
    if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
    let event;
    try { event = await readRequestJson(request, 512); }
    catch (error) {
      return json({ error: "Invalid activity report." }, error instanceof RequestBodyTooLarge ? 413 : 400);
    }
    const { action, path } = event;
    if (!actions.has(action) || typeof path !== "string" || !/^\/(?:[a-z0-9-]{1,100}(?:\.html)?\/?)?$/i.test(path)) {
      return json({ error: "Invalid activity report." }, 400);
    }
    if (/^\/admin(?:\.html)?\/?$/i.test(path)) return noContent();

    const ip = request.headers.get("CF-Connecting-IP");
    if (ip && await rateLimitReached(env, `site-activity:${ip}`, 60_000, 20)) return noContent();
    const user = await readCurrentUser(request, env);
    if (user?.isAdmin) return noContent();
    await env.DB.prepare("INSERT INTO site_activity (action, path, user_id, created_at) VALUES (?, ?, ?, ?)")
      .bind(action, path, user?.id ?? null, Date.now()).run();
    return noContent();
  } catch (error) {
    console.error("Site activity unavailable", error.name);
    return json({ error: "Site activity is temporarily unavailable." }, 503);
  }
}
