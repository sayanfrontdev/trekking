import { readCurrentUser } from "./auth.mjs";
import { ADMIN_EMAIL } from "./submissions.mjs";
import { readRequestJson } from "./request-input.mjs";

const blockDurations = { "1h": 3_600_000, "24h": 86_400_000, "7d": 604_800_000 };
const pageSize = 50;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function handleAdminAccounts(request, env) {
  const url = new URL(request.url);
  const accountPath = /^\/api\/admin\/accounts\/([a-zA-Z0-9-]{1,80})$/.exec(url.pathname);
  const isList = url.pathname === "/api/admin/accounts" && request.method === "GET";
  if (!isList && !accountPath) return null;
  if (!isList && !["PATCH", "DELETE"].includes(request.method)) {
    return json({ error: "Unsupported account action." }, 405);
  }
  if (!isList && request.headers.get("Origin") !== url.origin) {
    return json({ error: "This request could not be verified." }, 403);
  }

  try {
    const admin = await readCurrentUser(request, env);
    if (!admin || admin.email.toLowerCase() !== ADMIN_EMAIL || !admin.providerVerified) {
      return json({ error: "Admin access is required." }, admin ? 403 : 401);
    }
    const now = Date.now();
    if (isList) {
      const page = Number(url.searchParams.get("page") || "1");
      if (!Number.isSafeInteger(page) || page < 1 || page > 1_000_000) return json({ error: "Invalid page." }, 400);
      const search = (url.searchParams.get("q") || "").trim().toLowerCase().slice(0, 120);
      const { results } = await env.DB.prepare(`
        SELECT u.id, u.name, u.email, u.created_at, u.email_verified, u.blocked_until,
          CASE WHEN u.email_verified = 1 AND u.blocked_until <= ? THEN
            (SELECT COUNT(*) FROM auth_sessions s WHERE s.user_id = u.id AND s.expires_at > ?)
            ELSE 0 END AS active_sessions
        FROM auth_users u
        WHERE instr(lower(u.name), ?) > 0 OR instr(lower(u.email), ?) > 0
        ORDER BY u.created_at DESC, u.id DESC
        LIMIT ? OFFSET ?
      `).bind(now, now, search, search, pageSize + 1, (page - 1) * pageSize).all();
      return json({
        accounts: results.slice(0, pageSize).map(account => ({
          ...account,
          is_admin: account.email.toLowerCase() === ADMIN_EMAIL,
          blocked_until: account.blocked_until > now ? account.blocked_until : null
        })),
        hasMore: results.length > pageSize
      });
    }

    const id = accountPath[1];
    if (id === admin.id) return json({ error: "The administrator account is protected." }, 403);
    const target = await env.DB.prepare("SELECT email FROM auth_users WHERE id = ?").bind(id).first();
    if (!target) return json({ error: "This account no longer exists." }, 404);
    if (target.email.toLowerCase() === ADMIN_EMAIL) return json({ error: "The administrator account is protected." }, 403);

    if (request.method === "DELETE") {
      const result = await env.DB.prepare("DELETE FROM auth_users WHERE id = ? AND email <> ?").bind(id, ADMIN_EMAIL).run();
      return result.meta.changes ? json({ removed: true }) : json({ error: "This account changed. Refresh the list." }, 409);
    }

    let body;
    try { body = await readRequestJson(request, 2_000); } catch { return json({ error: "The account action could not be read." }, 400); }
    const duration = typeof body?.duration === "string" && Object.hasOwn(blockDurations, body.duration)
      ? blockDurations[body.duration] : 0;
    if (body?.action !== "unblock" && !(body?.action === "block" && duration)) {
      return json({ error: "Choose a block duration or unblock the account." }, 400);
    }
    const blockedUntil = body.action === "block" ? now + duration : 0;
    const update = env.DB.prepare("UPDATE auth_users SET blocked_until = ? WHERE id = ? AND email <> ?")
      .bind(blockedUntil, id, ADMIN_EMAIL);
    const [result] = blockedUntil
      ? await env.DB.batch([
        update,
        env.DB.prepare(`DELETE FROM auth_sessions WHERE user_id IN (
          SELECT id FROM auth_users WHERE id = ? AND email <> ? AND blocked_until = ?
        )`).bind(id, ADMIN_EMAIL, blockedUntil)
      ])
      : [await update.run()];
    return result.meta.changes ? json({ blockedUntil }) : json({ error: "This account changed. Refresh the list." }, 409);
  } catch (error) {
    console.error("Admin account request failed", error.name || "Error");
    return json({ error: "Account management is temporarily unavailable." }, 503);
  }
}
