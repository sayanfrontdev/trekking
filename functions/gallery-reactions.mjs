import { rateLimitReached, readCurrentUser } from "./auth.mjs";

export const galleryPreviewSize = 3;
const galleryPageSize = 20;
const validPhoto = value => typeof value === "string" && /^[^\s\u0000-\u001f\u007f]{1,360}$/.test(value);

export function galleryPublicName(value) {
  return value && !/\S+@\S+\.\S+/.test(value) ? value : "Trekking member";
}

export function galleryReactionSummaries(photos, rows) {
  const summaries = Object.fromEntries(photos.map(photo => [photo, {
    like: { count: 0, names: [], selected: false }, comment: { count: 0, names: [] }
  }]));
  for (const row of rows) {
    const summary = summaries[row.photo][row.kind];
    summary.count = row.total;
    const name = galleryPublicName(row.name);
    if (!summary.names.includes(name)) summary.names.push(name);
    if (row.kind === "like") summary.selected = Boolean(row.selected);
  }
  return summaries;
}

export async function galleryReactionResponse({ method, params, sameOrigin, readUser, readBody, allowComment, storage }) {
  const fail = (status, error) => ({ status, body: { error } });
  if (!["GET", "POST"].includes(method)) return fail(405, "Use GET or POST for gallery reactions.");
  if (method === "POST" && !sameOrigin) return fail(403, "This request could not be verified.");
  try {
    const user = await readUser();
    const signedIn = Boolean(user);
    if (method === "GET") {
      const photos = [...new Set(params.getAll("photo"))];
      if (!photos.length || photos.length > 24 || !photos.every(validPhoto)) return fail(400, "Choose a gallery photo.");
      const kind = params.get("kind");
      if (kind) {
        const offset = Number(params.get("offset") || 0);
        if (photos.length !== 1 || !["like", "comment"].includes(kind) || !Number.isSafeInteger(offset) || offset < 0) {
          return fail(400, "Choose a valid gallery reaction list.");
        }
        const rows = await storage.list(photos[0], kind, galleryPageSize + 1, offset);
        const entries = rows.slice(0, galleryPageSize).map(row => ({ name: galleryPublicName(row.name), body: row.body }));
        return { status: 200, body: { signedIn, entries, next: rows.length > galleryPageSize ? offset + galleryPageSize : null } };
      }
      return { status: 200, body: { signedIn, photos: await storage.summary(photos, user?.id) } };
    }

    if (!user) return fail(401, "Sign in to like or comment on a photo.");
    let input;
    try { input = await readBody(); } catch { return fail(400, "This reaction could not be read."); }
    if (!validPhoto(input?.photo)) return fail(400, "Choose a gallery photo.");
    const { photo, liked, commentId } = input;
    const body = typeof input.comment === "string" ? input.comment.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim() : "";
    if (typeof liked !== "boolean" && (!body || body.length > 500 || typeof commentId !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(commentId))) {
      return fail(400, "Enter a comment of 1 to 500 characters.");
    }
    if (typeof liked !== "boolean" && !await allowComment(user.id)) return fail(429, "Wait a minute before posting another comment.");
    await storage.change(user.id, { photo, liked, body, commentId });
    return { status: 200, body: { signedIn, photos: await storage.summary([photo], user.id) } };
  } catch (error) {
    console.error("Gallery reactions unavailable:", error.name || "Error");
    return fail(503, "Gallery reactions are temporarily unavailable.");
  }
}

export async function handleGalleryReactionRequest(request, env, url) {
  const db = env.DB;
  const result = await galleryReactionResponse({
    method: request.method,
    params: url.searchParams,
    sameOrigin: !request.headers.has("Origin") || request.headers.get("Origin") === url.origin,
    readUser: () => readCurrentUser(request, env),
    async readBody() {
      if (Number(request.headers.get("Content-Length")) > 4096) throw new Error("Reaction request too large");
      const raw = await request.text();
      if (raw.length > 4096) throw new Error("Reaction request too large");
      return JSON.parse(raw);
    },
    allowComment: async userId => !await rateLimitReached(env, `gallery-comment:${userId}`, 60_000, 8),
    storage: {
      async summary(photos, userId) {
        const placeholders = photos.map(() => "?").join(",");
        const { results } = await db.prepare(`
          WITH ranked AS (
            SELECT r.photo, r.kind, u.name,
              COUNT(*) OVER (PARTITION BY r.photo, r.kind) AS total,
              MAX(r.user_id = ?) OVER (PARTITION BY r.photo, r.kind) AS selected,
              ROW_NUMBER() OVER (PARTITION BY r.photo, r.kind ORDER BY r.created_at DESC, r.id DESC) AS rank
            FROM gallery_reactions r JOIN auth_users u ON u.id = r.user_id
            WHERE r.photo IN (${placeholders})
          )
          SELECT photo, kind, name, total, selected FROM ranked WHERE rank <= ? ORDER BY rank
        `).bind(userId || "", ...photos, galleryPreviewSize).all();
        return galleryReactionSummaries(photos, results);
      },
      async list(photo, kind, limit, offset) {
        const { results } = await db.prepare(`
          SELECT u.name, r.body FROM gallery_reactions r JOIN auth_users u ON u.id = r.user_id
          WHERE r.photo = ? AND r.kind = ? ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?
        `).bind(photo, kind, limit, offset).all();
        return results;
      },
      async change(userId, { photo, liked, body, commentId }) {
        if (liked === false) {
          await db.prepare("DELETE FROM gallery_reactions WHERE photo = ? AND user_id = ? AND kind = 'like'").bind(photo, userId).run();
          return;
        }
        const createdAt = new Date().toISOString();
        if (liked === true) {
          await db.prepare(`INSERT INTO gallery_reactions (id, photo, user_id, kind, created_at) VALUES (?, ?, ?, 'like', ?)
            ON CONFLICT (photo, user_id) WHERE kind = 'like' DO NOTHING`).bind(crypto.randomUUID(), photo, userId, createdAt).run();
          return;
        }
        await db.prepare(`INSERT INTO gallery_reactions (id, photo, user_id, kind, body, created_at) VALUES (?, ?, ?, 'comment', ?, ?)
          ON CONFLICT (id) DO NOTHING`).bind(`${userId}:${commentId}`, photo, userId, body, createdAt).run();
      }
    }
  });
  return Response.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
