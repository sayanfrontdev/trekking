import { profileImageResponse, rateLimitReached, readCurrentUser } from "./auth.mjs";
import { googleAvatarUrl } from "./oauth-identity.mjs";
import { featureEnabled } from "./site-feature-policy.mjs";
import { ADMIN_EMAIL } from "./submissions.mjs";

const maxFileBytes = 10 * 1024 * 1024;
const chunkBytes = 512 * 1024;
const pageSize = 50;
const memberIdPattern = /^[a-zA-Z0-9-]{1,80}$/;
const cacheHeaders = { "Cache-Control": "private, no-store" };

function json(body, status = 200) {
  return Response.json(body, { status, headers: cacheHeaders });
}

function chatHub(env) {
  return env.SUBMISSION_HUB.get(env.SUBMISSION_HUB.idFromName("support-chat"));
}

function broadcastUpdate(env, ctx, memberId) {
  if (!env.SUBMISSION_HUB || !featureEnabled("LIVE_UPDATES")) return;
  ctx.waitUntil(chatHub(env).fetch("https://support-chat/broadcast-support", {
    method: "POST", body: memberId
  }).catch(() => {}));
}

async function boundedForm(request) {
  const maxRequestBytes = maxFileBytes + 32 * 1024;
  if (Number(request.headers.get("Content-Length")) > maxRequestBytes) return null;
  if (!request.body) throw new Error("No upload body");
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxRequestBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return new Response(new Blob(chunks), {
    headers: { "Content-Type": request.headers.get("Content-Type") || "" }
  }).formData();
}

function fileType(bytes, declaredType) {
  const ascii = new TextDecoder().decode(bytes.slice(0, 12));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte)) return "image/png";
  if (ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a")) return "image/gif";
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "image/webp";
  if (declaredType === "video/mp4" && ascii.slice(4, 8) === "ftyp") return "video/mp4";
  if (declaredType === "video/webm" && [26, 69, 223, 163].every((byte, i) => bytes[i] === byte)) return "video/webm";
  return "application/octet-stream";
}

function messagePayload(row, hideSeen = false) {
  return {
    id: row.id,
    fromAdmin: Boolean(row.from_admin),
    text: row.body,
    createdAt: row.created_at,
    editedAt: row.edited_at,
    deletedAt: row.deleted_at,
    seenAt: hideSeen ? null : row.seen_at,
    file: row.file_name ? { name: row.file_name, type: row.file_type, size: row.file_size, url: `/api/support-chat/files/${row.id}` } : null
  };
}

const messageFields = "id, from_admin, body, file_name, file_type, file_size, created_at, edited_at, deleted_at, seen_at";

async function readChatMember(env, user, memberId) {
  if (user.id === memberId) {
    const avatarUrl = user.avatarUrl?.startsWith("/api/auth/profile-image?")
      ? user.avatarUrl : googleAvatarUrl(user.avatarUrl);
    return { name: user.name, avatarUrl };
  }
  const member = await env.DB.prepare(`
    SELECT u.name, u.avatar_url, i.updated_at FROM auth_users u
    LEFT JOIN auth_profile_images i ON i.user_id = u.id
    WHERE u.id = ? AND EXISTS (SELECT 1 FROM support_messages m WHERE m.member_id = u.id)
  `).bind(memberId).first();
  if (!member) return null;
  const avatarUrl = member.updated_at
    ? `/api/support-chat/avatar?${new URLSearchParams({ member: memberId, v: member.updated_at })}`
    : googleAvatarUrl(member.avatar_url);
  return { name: member.name, avatarUrl };
}

async function readChatAvatar(env, memberId) {
  const image = await env.DB.prepare(`
    SELECT i.mime_type, i.data FROM auth_profile_images i
    WHERE i.user_id = ? AND EXISTS (SELECT 1 FROM support_messages m WHERE m.member_id = i.user_id)
  `).bind(memberId).first();
  return profileImageResponse(image, cacheHeaders["Cache-Control"]);
}

async function readMessages(env, url, user, memberId, admin) {
  const before = Number(url.searchParams.get("before") || 0);
  const after = Number(url.searchParams.get("after") || 0);
  const forward = url.searchParams.has("after");
  const changeCursor = url.searchParams.has("changesAfter") ? Number(url.searchParams.get("changesAfter")) : null;
  if ([before, after, changeCursor ?? 0].some(value => !Number.isSafeInteger(value) || value < 0) || (before && forward)) {
    return json({ error: "Invalid message cursor." }, 400);
  }
  const query = env.DB.prepare(forward
    ? `SELECT ${messageFields} FROM support_messages WHERE member_id = ? AND id > ? ORDER BY id ASC LIMIT ?`
    : `SELECT ${messageFields} FROM support_messages WHERE member_id = ? AND (? = 0 OR id < ?) ORDER BY id DESC LIMIT ?`);
  const page = forward ? query.bind(memberId, after, pageSize + 1) : query.bind(memberId, before, before, pageSize + 1);
  const changes = changeCursor === null
    ? env.DB.prepare("SELECT COALESCE(MAX(id), 0) AS change_id FROM support_message_changes WHERE member_id = ?").bind(memberId)
    : env.DB.prepare(`
        SELECT c.id AS change_id, m.* FROM support_message_changes c
        JOIN support_messages m ON m.id = c.message_id
        WHERE c.member_id = ? AND c.id > ? ORDER BY c.id ASC LIMIT ?
      `).bind(memberId, changeCursor, pageSize + 1);
  const [[{ results }, { results: changeRows }], memberProfile] = await Promise.all([
    env.DB.batch([page, changes]), readChatMember(env, user, memberId)
  ]);
  const receiptsEnabled = featureEnabled("CHAT_READ_RECEIPTS");
  const payload = row => messagePayload(row, !receiptsEnabled && Boolean(row.from_admin) === admin);
  const messages = results.slice(0, pageSize).map(payload);
  const updates = changeCursor === null ? [] : changeRows.slice(0, pageSize);
  return json({
    messages: forward ? messages : messages.reverse(), hasMore: results.length > pageSize, memberProfile,
    updates: updates.map(payload),
    changeCursor: changeCursor === null ? changeRows[0].change_id : updates.at(-1)?.change_id ?? changeCursor,
    hasMoreChanges: changeCursor !== null && changeRows.length > pageSize
  });
}

async function actionBody(request) {
  try {
    if (Number(request.headers.get("Content-Length")) > 24_000) return null;
    const body = await request.text();
    return body.length <= 24_000 ? JSON.parse(body) : null;
  } catch { return null; }
}

async function updateMessage(request, env, ctx, memberId, fromAdmin, id) {
  const author = Number(fromAdmin);
  const deleting = request.method === "DELETE";
  let query;
  if (deleting) {
    query = env.DB.prepare(`UPDATE support_messages SET body = '', file_name = NULL, file_type = NULL, file_size = NULL, deleted_at = ?
      WHERE id = ? AND member_id = ? AND from_admin = ? AND deleted_at IS NULL`).bind(Date.now(), id, memberId, author);
  } else {
    const body = await actionBody(request);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 4000) return json({ error: "Enter a message of up to 4,000 characters." }, 400);
    query = env.DB.prepare(`UPDATE support_messages SET body = ?, edited_at = MAX(?, COALESCE(edited_at, 0) + 1)
      WHERE id = ? AND member_id = ? AND from_admin = ? AND deleted_at IS NULL AND body <> '' AND body <> ?`)
      .bind(text, Date.now(), id, memberId, author, text);
  }
  const result = await query.run();
  if (result.meta.changes) {
    broadcastUpdate(env, ctx, memberId);
    return json({ updated: true });
  }
  const existing = await env.DB.prepare("SELECT body, deleted_at FROM support_messages WHERE id = ? AND member_id = ? AND from_admin = ?")
    .bind(id, memberId, author).first();
  if (!existing || (deleting ? !existing.deleted_at : existing.deleted_at || !existing.body)) {
    return json({ error: "This message is unavailable." }, 404);
  }
  return json({ updated: false });
}

async function markMessagesSeen(request, env, ctx, memberId, fromAdmin) {
  const body = await actionBody(request);
  if (!Array.isArray(body?.ids) || !body.ids.length || body.ids.length > pageSize
      || body.ids.some(id => !Number.isSafeInteger(id) || id < 1)) {
    return json({ error: "Choose valid message IDs." }, 400);
  }
  const ids = [...new Set(body.ids)];
  const placeholders = ids.map(() => "?").join(", ");
  const result = await env.DB.prepare(`UPDATE support_messages SET seen_at = ?
    WHERE member_id = ? AND from_admin = ? AND seen_at IS NULL AND deleted_at IS NULL AND id IN (${placeholders})`)
    .bind(Date.now(), memberId, Number(!fromAdmin), ...ids).run();
  if (result.meta.changes) broadcastUpdate(env, ctx, memberId);
  return json({ updated: result.meta.changes });
}

async function sendMessage(request, env, ctx, user, memberId, fromAdmin) {
  if (await rateLimitReached(env, `support-send:${user.id}`, 60_000, 30)) {
    return json({ error: "Please wait a minute before sending another message." }, 429);
  }
  let form;
  try { form = await boundedForm(request); } catch { return json({ error: "The message or file could not be read." }, 400); }
  if (!form) return json({ error: "Files must be 10 MB or smaller." }, 413);
  const text = String(form.get("message") || "").trim();
  const requestKey = String(form.get("key") || "");
  const file = form.get("file");
  const hasFile = file instanceof File && file.size > 0;
  if (hasFile && !featureEnabled("CHAT_ATTACHMENTS")) return json({ error: "Chat attachments are currently turned off." }, 403);
  if (!/^[a-f0-9-]{36}$/.test(requestKey) || text.length > 4000 || (!text && !hasFile)) {
    return json({ error: "Enter a message of up to 4,000 characters or choose a file." }, 400);
  }
  if (hasFile && file.size > maxFileBytes) return json({ error: "Files must be 10 MB or smaller." }, 413);
  if (hasFile && await rateLimitReached(env, `support-uploads:${user.id}`, 60_000, 8)) {
    return json({ error: "Please wait a minute before uploading another file." }, 429);
  }
  const key = crypto.randomUUID();
  const bytes = hasFile ? new Uint8Array(await file.arrayBuffer()) : null;
  const name = hasFile ? file.name.replace(/[\u0000-\u001f\u007f/\\]/g, "_").slice(0, 160) || "attachment" : null;
  const statements = [env.DB.prepare(`
    INSERT INTO support_messages (message_key, request_key, member_id, from_admin, body, file_name, file_type, file_size, created_at)
    SELECT ?, ?, id, ?, ?, ?, ?, ?, ? FROM auth_users WHERE id = ? AND blocked_until <= ?
    ON CONFLICT (member_id, from_admin, request_key) DO NOTHING
  `).bind(key, requestKey, Number(fromAdmin), text, name, bytes ? fileType(bytes, file.type) : null,
    bytes?.length ?? null, Date.now(), memberId, Date.now())];
  if (bytes) {
    for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
      statements.push(env.DB.prepare(`INSERT INTO support_file_chunks (message_key, chunk_index, data)
        SELECT message_key, ?, ? FROM support_messages WHERE message_key = ?`)
        .bind(offset / chunkBytes, bytes.slice(offset, offset + chunkBytes), key));
    }
  }
  const [inserted] = await env.DB.batch(statements);
  const row = await env.DB.prepare(`SELECT ${messageFields} FROM support_messages
    WHERE member_id = ? AND from_admin = ? AND request_key = ?`).bind(memberId, Number(fromAdmin), requestKey).first();
  if (!row) return json({ error: "This conversation is unavailable." }, 404);
  if (inserted.meta.changes) broadcastUpdate(env, ctx, memberId);
  return json({ message: messagePayload(row, !featureEnabled("CHAT_READ_RECEIPTS")) }, inserted.meta.changes ? 201 : 200);
}

function byteRange(header, total) {
  if (!header) return { start: 0, end: total - 1 };
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, total - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  return Number.isSafeInteger(start) && start < total && end >= start ? { start, end } : null;
}

async function readAttachment(request, env, id, user, admin) {
  const file = await env.DB.prepare(`SELECT message_key, file_name, file_type, file_size FROM support_messages
    WHERE id = ? AND file_size > 0 AND (member_id = ? OR ? = 1)`).bind(id, user.id, Number(admin)).first();
  if (!file) return json({ error: "Attachment not found." }, 404);
  const range = request.headers.get("Range");
  const bounds = byteRange(range, file.file_size);
  if (!bounds) return new Response(null, { status: 416, headers: { ...cacheHeaders, "Content-Range": `bytes */${file.file_size}` } });
  const { start, end } = bounds;
  const inline = file.file_type !== "application/octet-stream" && !new URL(request.url).searchParams.has("download");
  const filename = encodeURIComponent(file.file_name.toWellFormed()).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16)}`);
  const headers = {
    ...cacheHeaders, "Content-Type": file.file_type,
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
    "Accept-Ranges": "bytes", "Content-Length": String(end - start + 1),
    "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin"
  };
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${file.file_size}`;
  let position = start;
  const body = request.method === "HEAD" ? null : new ReadableStream({
    async pull(controller) {
      const index = Math.floor(position / chunkBytes);
      const row = await env.DB.prepare("SELECT data FROM support_file_chunks WHERE message_key = ? AND chunk_index = ?")
        .bind(file.message_key, index).first();
      if (!row) throw new Error("Missing attachment chunk");
      const offset = position % chunkBytes;
      const bytes = ArrayBuffer.isView(row.data)
        ? new Uint8Array(row.data.buffer, row.data.byteOffset, row.data.byteLength)
        : new Uint8Array(row.data);
      const chunk = bytes.subarray(offset, offset + end - position + 1);
      if (!chunk.length) throw new Error("Empty attachment chunk");
      controller.enqueue(chunk);
      position += chunk.length;
      if (position > end) controller.close();
    }
  });
  return new Response(body, { status: range ? 206 : 200, headers });
}

async function readInbox(env, url, adminId) {
  const before = Number(url.searchParams.get("before") || 0);
  if (!Number.isSafeInteger(before) || before < 0) return json({ error: "Invalid conversation cursor." }, 400);
  const { results } = await env.DB.prepare(`
    SELECT u.id, u.name, u.email, m.id AS latest, m.created_at AS lastActivity, m.body, m.file_name
    FROM auth_users u
    JOIN support_messages m ON m.id = (SELECT MAX(id) FROM support_messages WHERE member_id = u.id)
    WHERE u.id <> ? AND (? = 0 OR m.id < ?) ORDER BY m.id DESC LIMIT ?
  `).bind(adminId, before, before, pageSize + 1).all();
  return json({ conversations: results.slice(0, pageSize), hasMore: results.length > pageSize });
}

async function readUnreadMessages(env, user, admin) {
  if (admin) {
    const { results: conversations } = await env.DB.prepare(`
      SELECT member_id AS member, COUNT(*) AS unread FROM support_messages
      WHERE from_admin = 0 AND seen_at IS NULL AND deleted_at IS NULL AND member_id <> ?
      GROUP BY member_id
    `).bind(user.id).all();
    return json({ unread: conversations.reduce((total, item) => total + item.unread, 0), conversations, adminInbox: true });
  }
  const result = await env.DB.prepare(`
    SELECT COUNT(*) AS unread FROM support_messages
    WHERE from_admin = 1 AND seen_at IS NULL AND deleted_at IS NULL AND member_id = ?
  `).bind(user.id).first();
  return json(result);
}

export async function handleSupportChat(request, env, ctx) {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/support-chat/")) return null;
  const action = url.pathname.slice("/api/support-chat/".length);
  if ((!["GET", "HEAD"].includes(request.method) || action === "events") && request.headers.get("Origin") !== url.origin) {
    return json({ error: "The chat request could not be verified." }, 403);
  }
  try {
    const user = await readCurrentUser(request, env);
    if (!user) return json({ error: "Sign in to use live chat." }, 401);
    const admin = featureEnabled("ADMIN_PANEL") && user.providerVerified && user.email.toLowerCase() === ADMIN_EMAIL;
    if (action === "events" && request.method === "GET") {
      if (!env.SUBMISSION_HUB || request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return json({ error: "Live updates are unavailable." }, 426);
      const tag = admin ? "admin" : `member:${user.id}`;
      return chatHub(env).fetch(new Request(`https://support-chat/connect?tag=${encodeURIComponent(tag)}`, request));
    }
    if (action === "inbox" && request.method === "GET") {
      return admin ? await readInbox(env, url, user.id) : json({ error: "Admin access is required." }, 403);
    }
    if (action === "unread" && request.method === "GET") return await readUnreadMessages(env, user, admin);
    if (action === "avatar" && request.method === "GET") {
      if (!admin) return json({ error: "Admin access is required." }, 403);
      const member = url.searchParams.get("member");
      if (!member || !memberIdPattern.test(member) || member === user.id) return profileImageResponse(null);
      return await readChatAvatar(env, member);
    }
    const file = /^files\/([1-9][0-9]{0,14})$/.exec(action);
    if (file && ["GET", "HEAD"].includes(request.method)) return await readAttachment(request, env, file[1], user, admin);
    const message = /^messages\/([1-9][0-9]{0,14})$/.exec(action);
    const reviewingMessage = message && ["PATCH", "DELETE"].includes(request.method);
    const readingMessages = action === "seen" && request.method === "POST";
    if (!reviewingMessage && !readingMessages && (action !== "messages" || !["GET", "POST"].includes(request.method))) {
      return json({ error: "Unknown chat request." }, 404);
    }
    const target = url.searchParams.get("member");
    if (target !== null && !admin) return json({ error: "Admin access is required." }, 403);
    if (target !== null && !memberIdPattern.test(target)) return json({ error: "Invalid member." }, 400);
    if (admin && target === null) {
      return request.method === "GET"
        ? json({ adminInbox: true })
        : json({ error: "Open Live chat in the admin panel and choose the member you want to reply to." }, 400);
    }
    if (admin && target === user.id) return json({ error: "Choose a member conversation from the inbox." }, 400);
    const member = target || user.id;
    if (reviewingMessage) return await updateMessage(request, env, ctx, member, admin, Number(message[1]));
    if (readingMessages) return await markMessagesSeen(request, env, ctx, member, admin);
    return request.method === "GET"
      ? await readMessages(env, url, user, member, admin)
      : await sendMessage(request, env, ctx, user, member, admin);
  } catch (error) {
    console.error("Support chat request failed", error.name || "Error");
    return json({ error: "Live chat is temporarily unavailable." }, 503);
  }
}
