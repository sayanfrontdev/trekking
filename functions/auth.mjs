import { verifyRecaptcha } from "./recaptcha.mjs";
import { accountEmail, emailProof } from "./email-verification.mjs";
import { exchangeOAuthIdentity, OAuthExchangeError, oauthCookieName, oauthDisplayName, oauthStateCookie } from "./oauth-identity.mjs";
import { featureEnabled } from "./site-feature-policy.mjs";
import { readRequestForm, readRequestJson, RequestBodyTooLarge, sameOrigin } from "./request-input.mjs";

export const ADMIN_EMAIL = "sayanmandal72011902@gmail.com";

const encoder = new TextEncoder();
const SESSION_SECONDS = 7 * 24 * 60 * 60;
// Cloudflare Workers Web Crypto caps PBKDF2 at 100,000 iterations.
const PASSWORD_ITERATIONS = 100_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BLOCKED_ACCOUNT_MESSAGE = "This account is temporarily blocked.";

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function cleanText(value, limit = 500) {
  return typeof value === "string"
    ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit)
    : "";
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0));
}

function randomToken(size = 32) {
  return bytesToBase64Url(crypto.getRandomValues(new Uint8Array(size)));
}

async function sha256(value) {
  return bytesToBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PASSWORD_ITERATIONS }, key, 256);
  return new Uint8Array(bits);
}

function equalBytes(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

function userPayload(row) {
  const avatarUrl = row.profile_image_updated_at
    ? `/api/auth/profile-image?v=${encodeURIComponent(row.profile_image_updated_at)}`
    : row.avatar_url || null;
  return { id: row.id, name: row.name, email: row.email, avatarUrl, emailVerified: Boolean(row.email_verified) };
}

function cookieToken(request, name = "trekking_session") {
  for (const part of (request.headers.get("Cookie") || "").split(";")) {
    const index = part.indexOf("=");
    if (index < 0 || part.slice(0, index).trim() !== name) continue;
    return part.slice(index + 1).trim();
  }
  return "";
}

function sessionCookie(token, maxAge = SESSION_SECONDS) {
  return `trekking_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

export async function rateLimitReached(env, scope, windowMs, limit) {
  const key = await sha256(scope);
  const now = Date.now();
  const row = await env.DB.prepare(`
    INSERT INTO auth_rate_limits (rate_key, window_started_at, attempts)
    VALUES (?, ?, 1)
    ON CONFLICT(rate_key) DO UPDATE SET
      attempts = CASE WHEN window_started_at <= ? THEN 1 ELSE attempts + 1 END,
      window_started_at = CASE WHEN window_started_at <= ? THEN ? ELSE window_started_at END
    RETURNING attempts
  `).bind(key, now, now - windowMs, now - windowMs, now).first();
  return (row?.attempts || 1) > limit;
}

export async function readCurrentUser(request, env) {
  const token = cookieToken(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const now = Date.now();
  const row = await env.DB.prepare(`
    SELECT s.provider_email, u.id, u.name, u.email, u.avatar_url, u.email_verified,
      u.password_hash IS NULL AS password_unset, i.updated_at AS profile_image_updated_at
    FROM auth_sessions s JOIN auth_users u ON u.id = s.user_id
    LEFT JOIN auth_profile_images i ON i.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.email_verified = 1 AND u.blocked_until <= ?
  `).bind(tokenHash, now, now).first();
  if (!row) return null;
  const providerVerified = row.provider_email === row.email;
  return {
    ...userPayload(row),
    providerVerified,
    isAdmin: providerVerified && row.email.toLowerCase() === ADMIN_EMAIL,
    canSetPassword: providerVerified && Boolean(row.password_unset)
  };
}

async function setupPassword(request, env, body) {
  const user = await readCurrentUser(request, env);
  if (!user?.providerVerified) return json({ error: "Verify your email with Google before setting a password." }, 403);
  if (!user.canSetPassword) return json({ error: "A password is already set for this account." }, 409);
  const name = cleanText(body.name, 120);
  const password = typeof body.password === "string" ? body.password : "";
  if (name.length < 2 || password.length < 12 || password.length > 128) {
    return json({ error: "Enter a username and a password between 12 and 128 characters." }, 400);
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePassword(password, salt);
  const tokenHash = await sha256(cookieToken(request));
  const now = Date.now();
  const result = await env.DB.prepare(`
    UPDATE auth_users SET name = ?, password_salt = ?, password_hash = ?
    WHERE id = ? AND email = ? AND email_verified = 1 AND blocked_until <= ? AND password_hash IS NULL
      AND EXISTS (SELECT 1 FROM auth_sessions WHERE token_hash = ? AND user_id = auth_users.id
                  AND provider_email = auth_users.email AND expires_at > ?)
  `).bind(name, bytesToBase64Url(salt), bytesToBase64Url(hash), user.id, user.email, now, tokenHash, now).run();
  if (!result.meta.changes) return json({ error: "Account access changed. Sign in with Google and try again." }, 409);
  return json({ user: await readCurrentUser(request, env) });
}

async function requireEmailProof(env, email, scope, body) {
  const now = Date.now();
  const proof = await emailProof(env, email, scope, body, {
    async save(key, hash) {
      await env.DB.prepare("DELETE FROM auth_email_codes WHERE expires <= ?").bind(now).run();
      return await env.DB.prepare(`INSERT INTO auth_email_codes VALUES (?, ?, ?)
        ON CONFLICT(scope) DO UPDATE SET hash=excluded.hash, expires=excluded.expires
        WHERE auth_email_codes.expires <= ? RETURNING scope`).bind(key, hash, now + 600000, now + 540000).first();
    },
    consume: (key, hash) => env.DB.prepare("DELETE FROM auth_email_codes WHERE scope=? AND hash=? AND expires>? RETURNING scope").bind(key, hash, now).first()
  });
  return proof && json(proof, proof.status);
}

async function changeEmail(request, env, body) {
  const user = await readCurrentUser(request, env);
  if (!user) return json({ error: "Sign in to change your email." }, 401);
  const email = accountEmail(body.email);
  if (!email || email === user.email) return json({ error: "Enter a different, valid email address." }, 400);
  if (await env.DB.prepare("SELECT id FROM auth_users WHERE email=?").bind(email).first()) return json({ error: "That email is already registered." }, 409);
  const pending = await requireEmailProof(env, email, `change:${user.id}:${user.email}`, body);
  if (pending) return pending;
  const [updated] = await env.DB.batch([
    env.DB.prepare("UPDATE OR IGNORE auth_users SET email=? WHERE id=? AND email=?").bind(email,user.id,user.email),
    env.DB.prepare("DELETE FROM auth_password_resets WHERE user_id=?").bind(user.id),
    env.DB.prepare("DELETE FROM auth_sessions WHERE user_id=? AND token_hash!=?").bind(user.id,await sha256(cookieToken(request)))
  ]);
  if (!updated.meta.changes) return json({ error: "Account details changed. Please try again." }, 409);
  return json({ user: await readCurrentUser(request, env) });
}

export function matchesImageSignature(bytes, mimeType) {
  if (mimeType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value);
  if (mimeType === "image/webp") return bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

export function profileImageResponse(row, cacheControl = "private, max-age=3600") {
  if (!row) return new Response("Profile photo not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const bytes = row.data instanceof ArrayBuffer
    ? new Uint8Array(row.data)
    : ArrayBuffer.isView(row.data)
      ? new Uint8Array(row.data.buffer, row.data.byteOffset, row.data.byteLength)
      : Uint8Array.from(row.data || []);
  return new Response(bytes, {
    headers: {
      "Content-Type": row.mime_type,
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff"
    }
  });
}

async function profileImage(request, env) {
  const user = await readCurrentUser(request, env);
  if (!user) return json({ error: "Sign in to manage your profile photo." }, 401);
  if (request.method === "GET") {
    const row = await env.DB.prepare("SELECT mime_type, data FROM auth_profile_images WHERE user_id = ?")
      .bind(user.id).first();
    return profileImageResponse(row);
  }
  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM auth_profile_images WHERE user_id = ?").bind(user.id).run();
    return json({ user: await readCurrentUser(request, env) });
  }
  if (request.method !== "POST") return json({ error: "Use POST to upload a profile photo." }, 405);
  if (await rateLimitReached(env, `profile-photo:${user.id}`, 60_000, 8)) {
    return json({ error: "Wait a minute before uploading another photo." }, 429);
  }
  let form;
  try { form = await readRequestForm(request, 1_100_000); }
  catch (error) {
    if (error instanceof RequestBodyTooLarge) return json({ error: "Choose an image smaller than 1 MB." }, 413);
    return json({ error: "The image upload could not be read." }, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a photo to upload." }, 400);
  if (file.size < 1 || file.size > 1_048_576) return json({ error: "Choose an image smaller than 1 MB." }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesImageSignature(bytes, file.type)) return json({ error: "Upload a valid JPG, PNG, or WebP image." }, 415);
  const updatedAt = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO auth_profile_images (user_id, mime_type, data, updated_at)
    VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET
      mime_type = excluded.mime_type, data = excluded.data, updated_at = excluded.updated_at`)
    .bind(user.id, file.type, bytes, updatedAt).run();
  return json({ user: await readCurrentUser(request, env) });
}

async function createSessionCookie(env, user, { providerEmail = null, passwordHash = null } = {}) {
  const token = randomToken();
  const now = Date.now();
  await env.DB.prepare("DELETE FROM auth_sessions WHERE expires_at <= ?").bind(now).run();
  const result = await env.DB.prepare(`
    INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at, provider_email)
    SELECT ?, id, ?, ?, ? FROM auth_users WHERE id = ? AND email = ? AND email_verified = 1 AND blocked_until <= ?
      AND (? IS NULL OR password_hash = ?)
  `).bind(await sha256(token), now + SESSION_SECONDS * 1000, new Date(now).toISOString(),
    providerEmail, user.id, user.email, now, passwordHash, passwordHash).run();
  return result.meta.changes ? sessionCookie(token) : null;
}

async function createSession(env, user) {
  const cookie = await createSessionCookie(env, user, { passwordHash: user.password_hash });
  return cookie
    ? json({ user: userPayload(user) }, 200, { "Set-Cookie": cookie })
    : json({ error: "Account access changed. Please try again later." }, 403);
}

async function login(env, body) {
  const email = accountEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!EMAIL_RE.test(email) || password.length < 1 || password.length > 128) {
    return json({ error: "Email or password is incorrect." }, 401);
  }
  const row = await env.DB.prepare("SELECT * FROM auth_users WHERE email = ?").bind(email).first();
  const salt = row?.password_salt ? base64UrlToBytes(row.password_salt) : new Uint8Array(16);
  const candidate = await derivePassword(password, salt);
  const expected = row?.password_hash ? base64UrlToBytes(row.password_hash) : new Uint8Array(32);
  if (!row?.password_hash || !equalBytes(candidate, expected)) return json({ error: "Email or password is incorrect." }, 401);
  if (row.blocked_until > Date.now()) return json({ error: BLOCKED_ACCOUNT_MESSAGE }, 403);
  if (!row.email_verified) {
    const pending = await requireEmailProof(env, email, `login:${row.id}`, body);
    if (pending) return pending;
    const updated = await env.DB.prepare("UPDATE auth_users SET email_verified=1 WHERE id=? AND email=? AND password_hash=? RETURNING *").bind(row.id,email,row.password_hash).first();
    if (!updated) return json({ error: "Account details changed. Please sign in again." }, 409);
    return createSession(env, updated);
  }
  return createSession(env, row);
}

function oauthReady(provider, env) {
  return provider === "google"
    ? Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim())
    : Boolean(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);
}

async function beginOAuth(provider, request, env) {
  if (!oauthReady(provider, env)) return json({ error: `${provider} sign-in credentials are not configured in Cloudflare Worker secrets.` }, 503);
  const requestUrl = new URL(request.url);
  const returnTo = requestUrl.searchParams.get("return_to");
  const returnToAdmin = returnTo === "/admin";
  const state = `${randomToken(24)}${returnToAdmin ? ".admin" : returnTo === "/support-chat" ? ".support" : ""}`;
  const nonce = randomToken(24);
  await env.DB.prepare("DELETE FROM auth_oauth_states WHERE expires_at <= ?").bind(Date.now()).run();
  await env.DB.prepare("INSERT INTO auth_oauth_states (state, provider, nonce, expires_at) VALUES (?, ?, ?, ?)")
    .bind(state, provider, nonce, Date.now() + 10 * 60_000).run();
  const google = provider === "google";
  const callback = `${requestUrl.origin}/auth/${provider}/callback`;
  const params = new URLSearchParams({
    client_id: google ? env.GOOGLE_CLIENT_ID.trim() : env.APPLE_CLIENT_ID,
    redirect_uri: callback,
    response_type: "code",
    response_mode: google ? "query" : "form_post",
    scope: google ? "openid email profile" : "email name",
    state,
    nonce
  });
  if (google && (returnToAdmin || requestUrl.searchParams.get("signup") === "1")) params.set("prompt", "select_account");
  const endpoint = google ? "https://accounts.google.com/o/oauth2/v2/auth" : "https://appleid.apple.com/auth/authorize";
  return new Response(null, { status: 302, headers: {
    Location: `${endpoint}?${params}`,
    "Set-Cookie": oauthStateCookie(provider, state, new URL(callback).protocol === "https:"),
    "Cache-Control": "no-store"
  } });
}

function oauthError(message, status = 400) {
  const escaped = message.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return new Response(`<!doctype html><meta charset="utf-8"><title>Sign-in unavailable</title><main style="font:16px system-ui;max-width:560px;margin:12vh auto;padding:24px"><h1>Sign-in could not be completed</h1><p>${escaped}</p><a href="/">Return to TREKKING</a></main>`, {
    status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
  });
}

async function appleClientSecret(env) {
  const now = Math.floor(Date.now() / 1000);
  const head = bytesToBase64Url(encoder.encode(JSON.stringify({ alg: "ES256", kid: env.APPLE_KEY_ID }))) ;
  const body = bytesToBase64Url(encoder.encode(JSON.stringify({ iss: env.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: env.APPLE_CLIENT_ID })));
  const pem = env.APPLE_PRIVATE_KEY.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const pkcs8 = Uint8Array.from(atob(pem), character => character.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", pkcs8, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, encoder.encode(`${head}.${body}`));
  return `${head}.${body}.${bytesToBase64Url(new Uint8Array(signature))}`;
}

async function oauthCallback(provider, request, env) {
  let params;
  if (request.method === "GET") params = new URL(request.url).searchParams;
  else {
    let form;
    try { form = await readRequestForm(request, 16_000); }
    catch (error) {
      if (error instanceof RequestBodyTooLarge) return oauthError("The provider response was too large.", 413);
      return oauthError("The provider response could not be read.");
    }
    params = new URLSearchParams([...form.entries()].map(([key, value]) => [key, String(value)]));
  }
  const state = params.get("state") || "";
  if (!state || state !== cookieToken(request, oauthCookieName(provider))) {
    return oauthError("The sign-in session expired or was cancelled. Please try again.");
  }
  const flow = await env.DB.prepare(`DELETE FROM auth_oauth_states
    WHERE state = ? AND provider = ? AND expires_at > ? RETURNING nonce`)
    .bind(state, provider, Date.now()).first();
  if (!flow || params.has("error")) return oauthError("The sign-in session expired or was cancelled. Please try again.");
  const code = params.get("code");
  if (!code || !oauthReady(provider, env)) return oauthError("The provider response was incomplete.");
  let stage = "provider exchange";
  try {
    const google = provider === "google";
    const claims = await exchangeOAuthIdentity(provider, {
      code,
      redirectUri: `${new URL(request.url).origin}/auth/${provider}/callback`,
      clientId: google ? env.GOOGLE_CLIENT_ID.trim() : env.APPLE_CLIENT_ID,
      clientSecret: google ? env.GOOGLE_CLIENT_SECRET.trim() : await appleClientSecret(env),
      nonce: flow.nonce
    });
    if (!claims) return oauthError("The identity response could not be verified.", 401);
    stage = "account storage";
    const email = claims.email.toLowerCase();
    const subColumn = provider === "google" ? "google_sub" : "apple_sub";
    let user = await env.DB.prepare(`SELECT * FROM auth_users WHERE ${subColumn} = ?`).bind(claims.sub).first();
    if (!user) user = await env.DB.prepare("SELECT * FROM auth_users WHERE email = ?").bind(email).first();
    if (!user) {
      const id = crypto.randomUUID();
      const name = cleanText(oauthDisplayName(provider, claims, params), 120) || email.split("@")[0];
      await env.DB.prepare("INSERT INTO auth_users (id, email, name, email_verified, created_at) VALUES (?, ?, ?, 1, ?) ON CONFLICT(email) DO NOTHING")
        .bind(id, email, name, new Date().toISOString()).run();
      user = await env.DB.prepare("SELECT * FROM auth_users WHERE email = ?").bind(email).first();
    }
    if (user?.blocked_until > Date.now()) return oauthError(BLOCKED_ACCOUNT_MESSAGE, 403);
    const avatar = provider === "google" && /^https:\/\/(?:[^/]+\.)?googleusercontent\.com\//.test(claims.picture || "") ? claims.picture : user.avatar_url;
    user = await env.DB.prepare(`UPDATE auth_users SET password_hash=CASE WHEN email_verified=1 THEN password_hash END, password_salt=CASE WHEN email_verified=1 THEN password_salt END, ${subColumn} = ?, avatar_url = ?, email_verified = 1
      WHERE id = ? AND (${subColumn} IS NULL OR ${subColumn} = ?) RETURNING *`)
      .bind(claims.sub, avatar || null, user.id, claims.sub).first();
    if (!user) return oauthError("That email is already linked to a different social account.", 409);
    stage = "session creation";
    const cookie = await createSessionCookie(env, user, { providerEmail: google ? email : null });
    if (!cookie) return oauthError("Account access changed. Please try again later.", 403);
    const signedInAsAdmin = google && email === ADMIN_EMAIL && user.email === email;
    const destination = featureEnabled("ADMIN_PANEL") && (signedInAsAdmin || state.endsWith(".admin"))
      ? "/admin" : featureEnabled("SUPPORT_CHAT") && state.endsWith(".support") ? "/support-chat" : "/";
    return new Response(null, { status: 303, headers: { Location: destination, "Set-Cookie": cookie, "Cache-Control": "no-store" } });
  } catch (error) {
    const detail = error instanceof OAuthExchangeError ? `HTTP ${error.status} ${error.reason}` : error.name || "Error";
    console.error(`${provider} sign-in failed during ${stage}:`, detail);
    if (error instanceof OAuthExchangeError && error.reason === "invalid_grant") {
      return oauthError("This sign-in request expired. Return to Trekking and choose your sign-in method again.");
    }
    return stage === "provider exchange"
      ? oauthError("The identity provider could not complete sign-in. Please try again.", 502)
      : oauthError("Trekking could not open your account. Please try again.", 503);
  }
}

async function forgotPassword(request, env, body) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return json({ error: "Password reset email is not configured yet. Please contact the site administrator." }, 503);
  const email = accountEmail(body.email);
  if (!email) return json({ error: "Enter a valid email address." }, 400);
  const user = await env.DB.prepare("SELECT id FROM auth_users WHERE email = ?").bind(email).first();
  if (user && !await rateLimitReached(env, `password-reset-email:${user.id}`, 60_000, 1)) {
    const token = randomToken();
    const tokenHash = await sha256(token);
    const expiresAt = Date.now() + 30 * 60_000;
    await env.DB.prepare("DELETE FROM auth_password_resets WHERE user_id = ?").bind(user.id).run();
    await env.DB.prepare("INSERT INTO auth_password_resets (token_hash, user_id, expires_at, created_at) SELECT ?, id, ?, ? FROM auth_users WHERE id=? AND email=?")
      .bind(tokenHash, expiresAt, new Date().toISOString(), user.id, email).run();
    const resetUrl = `${new URL(request.url).origin}/reset-password.html#token=${encodeURIComponent(token)}`;
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [email], subject: "Reset your TREKKING password", text: `Choose a new password within 30 minutes: ${resetUrl}` }),
      signal: AbortSignal.timeout(15_000)
    }).catch(() => null);
    if (!sent?.ok) {
      await env.DB.prepare("DELETE FROM auth_password_resets WHERE token_hash = ?").bind(tokenHash).run();
      console.error("Password reset email delivery failed", sent?.status || "Unavailable");
    }
  }
  return json({ message: "If an account exists for that email, a password reset link has been sent." });
}

async function resetPassword(env, body) {
  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[\w-]{43}$/.test(token) || password.length < 12 || password.length > 128) return json({ error: "Use a reset link and a password between 12 and 128 characters." }, 400);
  const tokenHash = await sha256(token);
  const reset = await env.DB.prepare("SELECT user_id FROM auth_password_resets WHERE token_hash = ? AND expires_at > ?")
    .bind(tokenHash, Date.now()).first();
  if (!reset) return json({ error: "This reset link is invalid or expired. Request a new one." }, 400);
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = bytesToBase64Url(saltBytes);
  const hash = bytesToBase64Url(await derivePassword(password, saltBytes));
  const now = Date.now();
  const [updated] = await env.DB.batch([
    env.DB.prepare(`UPDATE auth_users SET password_salt = ?, password_hash = ? WHERE id = ? AND EXISTS
      (SELECT 1 FROM auth_password_resets WHERE user_id = auth_users.id AND token_hash = ? AND expires_at > ?)`)
      .bind(salt, hash, reset.user_id, tokenHash, now),
    env.DB.prepare("DELETE FROM auth_password_resets WHERE user_id IN (SELECT id FROM auth_users WHERE id = ? AND password_salt = ?)").bind(reset.user_id, salt),
    env.DB.prepare("DELETE FROM auth_sessions WHERE user_id IN (SELECT id FROM auth_users WHERE id = ? AND password_salt = ?)").bind(reset.user_id, salt)
  ]);
  if (!updated.meta.changes) return json({ error: "This reset link is invalid or expired. Request a new one." }, 400);
  return json({ message: "Your password has been updated. Sign in with your new password." });
}

export async function handleAuthRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const oauthStart = /^\/auth\/(google|apple)$/.exec(path);
  const oauthCallbackMatch = /^\/auth\/(google|apple)\/callback$/.exec(path);
  if (oauthStart && request.method === "GET") return beginOAuth(oauthStart[1], request, env);
  if (oauthCallbackMatch && ["GET", "POST"].includes(request.method)) return oauthCallback(oauthCallbackMatch[1], request, env);
  if (path === "/api/auth/providers" && request.method === "GET") {
    return json({ providers: {
      google: featureEnabled("GOOGLE_SIGN_IN") && oauthReady("google", env),
      apple: featureEnabled("APPLE_SIGN_IN") && oauthReady("apple", env)
    } });
  }
  if (!path.startsWith("/api/auth/")) return null;
  if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
  const action = path.slice("/api/auth/".length);
  try {
    if (action === "profile-image") return await profileImage(request, env);
    if (action === "me" && request.method === "GET") {
      return json({ user: await readCurrentUser(request, env) });
    }
    if (action === "logout" && request.method === "POST") {
      const token = cookieToken(request);
      if (token) await env.DB.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
      return json({ user: null }, 200, { "Set-Cookie": sessionCookie("", 0) });
    }
    if (action === "register" && request.method === "POST") {
      return json({ error: "Use a connected sign-in provider to create your account." }, 405);
    }
    if (!["change-email", "login", "forgot-password", "reset-password", "setup-password"].includes(action) || request.method !== "POST") {
      return json({ error: "Unsupported account action." }, 405);
    }
    let body;
    try { body = await readRequestJson(request); } catch {
      return json({ error: "The account request could not be read." }, 400);
    }
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (action === "setup-password") {
      if (await rateLimitReached(env, `${action}:${ip}`, 60_000, 8)) return json({ error: "Too many password setup attempts. Please wait one minute." }, 429);
      return await setupPassword(request, env, body);
    }
    if (await rateLimitReached(env, `${action}:${ip}`, 60_000, 8)) return json({ error: "Too many sign-in attempts. Please wait one minute." }, 429);
    const captcha = await verifyRecaptcha(body.recaptchaToken, env.RECAPTCHA_API_KEY, request);
    if (!captcha.ok) return json({ error: captcha.error }, 400);
    if (action === "change-email") return await changeEmail(request, env, body);
    if (action === "login") return await login(env, body);
    if (action === "forgot-password") return await forgotPassword(request, env, body);
    return await resetPassword(env, body);
  } catch (error) {
    console.error("Cloudflare auth request failed", error);
    return json({ error: "Account access is temporarily unavailable. Please try again." }, 500);
  }
}
