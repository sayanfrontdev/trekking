import { createServer } from "node:http";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHmac, createHash, createSign } from "node:crypto";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { handleDestinationWeather } from "./functions/destination-weather.mjs";
import { sitePromotionResponse } from "./functions/site-promotion.mjs";
import siteFeatureDefaults from "./functions/site-feature-values.mjs";
import { disabledApiFeature, featureEnabled } from "./functions/site-feature-policy.mjs";
import { configureBrowserApp, readBundledMedia, readFeatureConfig } from "./scripts/feature-config.mjs";
import { siteAssetName } from "./functions/site-assets.mjs";
import { verifyRecaptcha } from "./functions/recaptcha.mjs";
import { accountRequest } from "./functions/account-decisions.mjs";
import { formatSiteSearchContext, siteSearchInstruction } from "./functions/site-search-context.mjs";
import { resolveJourneyEnquiry, validateJourneyEnquiry } from "./functions/journey-enquiry.mjs";
import { accountEmail, emailProof } from "./functions/email-verification.mjs";
import { exchangeOAuthIdentity, googleAvatarUrl, OAuthExchangeError, oauthCookieName, oauthDisplayName, oauthStateCookie } from "./functions/oauth-identity.mjs";
import { galleryPreviewSize, galleryReactionResponse, galleryReactionSummaries } from "./functions/gallery-reactions.mjs";
import { contactEmail, hasJsonContentType } from "./functions/request-input.mjs";
import { messageDraftResponse } from "./functions/message-drafts.mjs";

const moduleUrl = typeof import.meta.url === "string" ? import.meta.url : "";
const root = moduleUrl ? path.dirname(fileURLToPath(moduleUrl)) : process.cwd();
try { process.loadEnvFile?.(path.join(root, ".env")); } catch { /* Optional local env file. */ }
const featureFile = path.join(root, "features.env");
const siteFeatures = existsSync(featureFile) ? readFeatureConfig(featureFile) : siteFeatureDefaults;
let bundledMedia;

const mimeTypes = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webp": "image/webp"
};
const requestCounts = new Map();
const scrypt = promisify(scryptCallback);
const dataDirectory = path.join(root, "data");
const dataFile = path.join(dataDirectory, "site-data.json");
const firebaseProjectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || "";
let firestore = null;
if (firebaseProjectId) {
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
    : null;
  const firebaseApp = initializeApp({
    projectId: firebaseProjectId,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || undefined,
    credential: serviceAccount ? cert(serviceAccount) : applicationDefault()
  });
  firestore = getFirestore(firebaseApp);
}
const storeCollections = {
  emailCodes: "emailCodes",
  users: "users",
  sessions: "sessions",
  passwordResets: "passwordResets",
  galleryReactions: "galleryReactions",
  bookings: "bookings",
  inquiries: "inquiries",
  payments: "payments"
};
const storeKeyFields = {
  emailCodes: "id",
  users: "id",
  sessions: "tokenHash",
  passwordResets: "tokenHash",
  galleryReactions: "id",
  bookings: "id",
  inquiries: "id",
  payments: "orderId"
};
const authRequestCounts = new Map();
const oauthStates = new Map();
let writeQueue = Promise.resolve();
let dataStoreInitialization;
const tripCatalog = {
  sandakphu: "Sandakphu: the trail above the clouds",
  "sandakphu-village-trail": "Singalila ridge and quiet villages",
  sikkim: "Sikkim, slowly",
  "sikkim-village-walk": "Sikkim village walks and monastery stays",
  darjeeling: "Tea trails & Darjeeling mornings",
  "darjeeling-tea-country": "Darjeeling tea country by foot",
  kashmir: "Kashmir, the great outdoors",
  "kashmir-meadows": "Kashmir meadow and lake escape",
  himachal: "Himachal beyond the postcards",
  "himachal-forest-paths": "Pine forest paths of Himachal",
  weekend: "A little further into the hills"
};

async function readStore() {
  if (firestore) {
    const entries = await Promise.all(Object.entries(storeCollections).map(async ([key, collection]) => {
      const snapshot = await firestore.collection(collection).get();
      return [key, snapshot.docs.map(document => document.data())];
    }));
    const store = Object.fromEntries(entries);
    store.users ||= [];
    store.sessions ||= [];
    store.passwordResets ||= [];
    store.bookings ||= [];
    store.inquiries ||= [];
    store.payments ||= [];
    return store;
  }
  if (process.env.NODE_ENV === "production") throw new Error("FIREBASE_PROJECT_ID is required in production.");
  try {
    const store = JSON.parse(await readFile(dataFile, "utf8"));
    store.users ||= [];
    store.sessions ||= [];
    store.passwordResets ||= [];
    store.bookings ||= [];
    store.inquiries ||= [];
    store.payments ||= [];
    return store;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return { users: [], sessions: [], passwordResets: [], bookings: [], inquiries: [], payments: [] };
  }
}

async function readInquiries() {
  if (firestore) {
    const snapshot = await firestore.collection("inquiries").get();
    return snapshot.docs.map(document => document.data());
  }
  return (await readStore()).inquiries;
}

function updateStore(update) {
  const operation = writeQueue.then(async () => {
    if (firestore) {
      const lockRef = firestore.collection("appMetadata").doc("storeWriteLock");
      return firestore.runTransaction(async transaction => {
        const lock = await transaction.get(lockRef);
        const snapshots = await Promise.all(Object.entries(storeCollections).map(([key, collection]) =>
          transaction.get(firestore.collection(collection)).then(snapshot => [key, snapshot])
        ));
        const prior = Object.fromEntries(snapshots.map(([key, snapshot]) => [key,
          snapshot.docs.map(document => document.data())
        ]));
        for (const key of Object.keys(storeCollections)) prior[key] ||= [];
        const next = structuredClone(prior);
        const value = update(next);

        for (const [key, collection] of Object.entries(storeCollections)) {
          const keyField = storeKeyFields[key];
          const before = new Map(prior[key].map(item => [String(item[keyField]), item]));
          const after = new Map(next[key].map(item => [String(item[keyField]), item]));
          const collectionRef = firestore.collection(collection);
          for (const [id] of before) if (!after.has(id)) transaction.delete(collectionRef.doc(id));
          for (const [id, item] of after) {
            if (!before.has(id) || JSON.stringify(before.get(id)) !== JSON.stringify(item)) {
              transaction.set(collectionRef.doc(id), item);
            }
          }
        }
        transaction.set(lockRef, { updatedAt: FieldValue.serverTimestamp(), revision: (lock.data()?.revision || 0) + 1 });
        return value;
      });
    }
    if (process.env.NODE_ENV === "production") throw new Error("FIREBASE_PROJECT_ID is required in production.");
    const store = await readStore();
    const result = update(store);
    await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
    const temporaryFile = `${dataFile}.${process.pid}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(store, null, 2), { mode: 0o600 });
    await rename(temporaryFile, dataFile);
    return result;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

function cleanText(value, maxLength = 500) {
  return typeof value === "string" ? value.trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, maxLength) : "";
}

function parseCookies(request) {
  return Object.fromEntries((request.headers.cookie || "").split(";").map(part => {
    const index = part.indexOf("=");
    return index < 0 ? ["", ""] : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  }).filter(([key]) => key));
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `trekking_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${secure}`);
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `trekking_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

async function currentUser(request) {
  const token = parseCookies(request).trekking_session;
  if (!token) return null;
  const store = await readStore();
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const session = store.sessions.find(item => item.tokenHash === tokenHash);
  if (!session || session.expiresAt <= Date.now()) return null;
  const user = store.users.find(item => item.id === session.userId);
  if (!user || !session.emailVerified || !verifiedAccount(user)) return null;
  const providerVerified = session.providerEmail === user.email
    || (session.providerEmail === undefined && !user.emailChanged && Boolean(user.providers?.google || user.providers?.apple));
  return { ...sessionAccount(user, providerVerified), canSetPassword: session.providerEmail === user.email && !user.passwordHash };
}

function verifiedAccount(user) {
  return Boolean(user.emailVerified || user.providers?.google || user.providers?.apple);
}

function publicAccount(user) {
  return { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl || null, emailVerified: verifiedAccount(user) };
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "").split(",").map(email => email.trim().toLowerCase()).filter(Boolean);
}

function sessionAccount(user, providerVerified) {
  const isAdmin = adminEmails().includes(user.email.toLowerCase())
    && (process.env.NODE_ENV !== "production" || providerVerified);
  return { ...publicAccount(user), providerVerified, isAdmin };
}

function sameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return ["GET", "HEAD"].includes(request.method);
  const protocol = request.socket.encrypted || request.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  try { return origin === new URL(`${protocol}://${request.headers.host}`).origin; } catch { return false; }
}

function allowAuthRequest(request, key = request.socket.remoteAddress || "unknown", windowMs = 60_000, limit = 8) {
  const now = Date.now();
  const entry = authRequestCounts.get(key);
  if (!entry || now - entry.startedAt >= windowMs) {
    authRequestCounts.set(key, { startedAt: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

async function createSession(user, response, providerEmail = null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const signedIn = await updateStore(store => {
    const account = store.users.find(item => item.id === user.id && item.email === user.email);
    if (!account || !verifiedAccount(account) || (providerEmail === null && account.passwordHash !== user.passwordHash)) return null;
    store.sessions = store.sessions.filter(item => item.expiresAt > Date.now());
    store.sessions.push({ tokenHash, userId: user.id, expiresAt, emailVerified: true, providerEmail });
    return account;
  });
  if (!signedIn) return null;
  setSessionCookie(response, token);
  return sessionAccount(signedIn, providerEmail === signedIn.email);
}

function oauthProviderReady(provider) {
  return provider === "google"
    ? Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim() && process.env.GOOGLE_REDIRECT_URI)
    : Boolean(process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID && process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY_PATH && process.env.APPLE_REDIRECT_URI);
}

async function createOAuthState(provider) {
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const flow = { provider, nonce, expiresAt: Date.now() + 10 * 60_000 };
  if (firestore) await firestore.collection("oauthStates").doc(state).set(flow);
  else oauthStates.set(state, flow);
  return { state, nonce };
}

async function consumeOAuthState(state) {
  if (!state) return null;
  if (!firestore) {
    const flow = oauthStates.get(state);
    oauthStates.delete(state);
    return flow || null;
  }
  const reference = firestore.collection("oauthStates").doc(state);
  return firestore.runTransaction(async transaction => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) return null;
    transaction.delete(reference);
    return snapshot.data();
  });
}

function sendOAuthError(response, status, message) {
  response.writeHead(status, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  response.end(`<!doctype html><meta charset="utf-8"><title>Sign-in unavailable</title><main style="font:16px system-ui;max-width:560px;margin:12vh auto;padding:24px"><h1>Sign-in could not be completed</h1><p>${message}</p><a href="/">Return to TREKKING</a></main>`);
}

async function oauthLogin(provider, claims, name, response) {
  const email = cleanText(claims.email, 254).toLowerCase();
  let user;
  try {
    user = await updateStore(store => {
      let account = store.users.find(item => item.providers?.[provider] === claims.sub)
        || store.users.find(item => item.email === email);
      if (account?.providers?.[provider] && account.providers[provider] !== claims.sub) return null;
      if (!account) {
        account = { id: randomBytes(12).toString("hex"), name: cleanText(name, 120) || email.split("@")[0], email, createdAt: new Date().toISOString() };
        store.users.push(account);
      }
      if (provider === "google") account.avatarUrl = googleAvatarUrl(claims.picture) || account.avatarUrl || "";
      if (!verifiedAccount(account)) {
        delete account.passwordHash;
        delete account.salt;
      }
      account.providers ||= {};
      account.providers[provider] = claims.sub;
      return account;
    });
  } catch (error) {
    console.error("Social account storage failed:", error.code || error.name || "Error");
    return sendOAuthError(response, 500, "Your account could not be saved.");
  }
  if (!user) return sendOAuthError(response, 409, "That email is already linked to a different social account.");
  const account = await createSession(user, response, email);
  if (!account) return sendOAuthError(response, 409, "Account details changed. Please sign in again.");
  response.writeHead(303, { Location: account.isAdmin && featureEnabled("ADMIN_PANEL", siteFeatures) ? "/admin" : "/", "Cache-Control": "no-store" });
  response.end();
}

async function beginOAuth(provider, response, signup) {
  if (!oauthProviderReady(provider)) return sendOAuthError(response, 503, `${provider === "google" ? "Google" : "Apple"} sign-in credentials are not configured on the server.`);
  const { state, nonce } = await createOAuthState(provider);
  const google = provider === "google";
  const callback = google ? process.env.GOOGLE_REDIRECT_URI : process.env.APPLE_REDIRECT_URI;
  const endpoint = google ? "https://accounts.google.com/o/oauth2/v2/auth" : "https://appleid.apple.com/auth/authorize";
  const params = new URLSearchParams({
    client_id: google ? process.env.GOOGLE_CLIENT_ID.trim() : process.env.APPLE_CLIENT_ID,
    redirect_uri: callback,
    response_type: "code",
    response_mode: google ? "query" : "form_post",
    scope: google ? "openid email profile" : "email name",
    state,
    nonce
  });
  if (google) params.set("access_type", "online");
  if (google && signup) params.set("prompt", "select_account");
  response.writeHead(302, {
    Location: `${endpoint}?${params}`,
    "Set-Cookie": oauthStateCookie(provider, state, new URL(callback).protocol === "https:"),
    "Cache-Control": "no-store"
  });
  response.end();
}

async function appleClientSecret() {
  const keyPath = path.resolve(root, process.env.APPLE_PRIVATE_KEY_PATH);
  const privateKey = await readFile(keyPath, "utf8");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: process.env.APPLE_KEY_ID })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iss: process.env.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: process.env.APPLE_CLIENT_ID })).toString("base64url");
  const unsigned = `${header}.${payload}`;
  const signer = createSign("SHA256");
  signer.update(unsigned);
  signer.end();
  return `${unsigned}.${signer.sign({ key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

async function finishOAuth(provider, request, response, params) {
  const state = params.get("state") || "";
  if (!state || state !== parseCookies(request)[oauthCookieName(provider)]) {
    return sendOAuthError(response, 400, "The sign-in session expired or was cancelled. Please try again.");
  }
  const flow = await consumeOAuthState(state);
  if (!flow || flow.provider !== provider || flow.expiresAt < Date.now() || params.has("error")) return sendOAuthError(response, 400, "The sign-in session expired or was cancelled. Please try again.");
  const code = params.get("code");
  if (!code || !oauthProviderReady(provider)) return sendOAuthError(response, 400, "The provider response was incomplete.");
  try {
    const google = provider === "google";
    const claims = await exchangeOAuthIdentity(provider, {
      code,
      redirectUri: google ? process.env.GOOGLE_REDIRECT_URI : process.env.APPLE_REDIRECT_URI,
      clientId: google ? process.env.GOOGLE_CLIENT_ID.trim() : process.env.APPLE_CLIENT_ID,
      clientSecret: google ? process.env.GOOGLE_CLIENT_SECRET.trim() : await appleClientSecret(),
      nonce: flow.nonce
    });
    if (!claims) return sendOAuthError(response, 401, "The identity response could not be verified.");
    return oauthLogin(provider, claims, oauthDisplayName(provider, claims, params), response);
  } catch (error) {
    const detail = error instanceof OAuthExchangeError ? `HTTP ${error.status} ${error.reason}` : error.name || "Error";
    console.error(`${provider} sign-in failed during provider exchange:`, detail);
    if (error instanceof OAuthExchangeError && error.reason === "invalid_grant") {
      return sendOAuthError(response, 400, "This sign-in request expired. Return to Trekking and choose your sign-in method again.");
    }
    return sendOAuthError(response, 502, "The identity provider could not complete sign-in. Please try again.");
  }
}

async function handleOAuthRequest(request, response, url) {
  const [, , provider, action = "start"] = url.pathname.split("/");
  if (!["google", "apple"].includes(provider)) return sendOAuthError(response, 404, "Identity provider not found.");
  if (action === "start" && request.method === "GET") return beginOAuth(provider, response, url.searchParams.get("signup") === "1");
  if (provider === "google" && action === "callback" && request.method === "GET") return finishOAuth(provider, request, response, url.searchParams);
  if (provider === "apple" && action === "callback" && request.method === "POST") {
    let body = "";
    for await (const chunk of request) {
      body += chunk;
      if (Buffer.byteLength(body) > 16_000) return sendOAuthError(response, 413, "The provider response was too large.");
    }
    return finishOAuth(provider, request, response, new URLSearchParams(body));
  }
  return sendOAuthError(response, 405, "Unsupported sign-in request.");
}

async function storeInquiry(type, payload) {
  const id = `${type.toUpperCase()}-${randomBytes(8).toString("hex").toUpperCase()}`;
  const createdAt = new Date().toISOString();
  await updateStore(store => {
    store.inquiries.push({ id, type, status: "received", createdAt, ...payload });
  });
  return { id, createdAt };
}

function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

async function readJson(request, maxBytes = 16_000) {
  if (!hasJsonContentType(request.headers["content-type"])) throw new Error("invalid_content_type");
  if (Number(request.headers["content-length"]) > maxBytes) throw new Error("request_too_large");
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > maxBytes) throw new Error("request_too_large");
    chunks.push(bytes);
  }
  const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("invalid_request_body");
  return body;
}

async function checkRecaptcha(request, response, body) {
  if (siteFeatures.RECAPTCHA !== true) return true;
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  const captcha = await verifyRecaptcha(body.recaptchaToken, process.env.RECAPTCHA_API_KEY || process.env.RECAPTCHA_SECRET_KEY,
    new Request(url, { headers: { "User-Agent": request.headers["user-agent"] || "" } }), true);
  if (!captcha.ok) sendJson(response, 400, { error: captcha.error });
  return captcha.ok;
}

function allowRequest(request) {
  const now = Date.now();
  const key = request.socket.remoteAddress || "unknown";
  const entry = requestCounts.get(key);
  if (!entry || now - entry.startedAt >= 60_000) {
    requestCounts.set(key, { startedAt: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= 15;
}

async function handleChat(request, response) {
  if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST to send a chat message." });
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  if (!allowRequest(request)) return sendJson(response, 429, { error: "Please wait a moment before sending another message." });
  if (!process.env.GEMINI_API_KEY) {
    return sendJson(response, 503, { error: "The AI assistant is not configured yet. Add GEMINI_API_KEY to the server environment." });
  }

  let body;
  try {
    body = await readJson(request);
  } catch (error) {
    const status = error.message === "request_too_large" ? 413 : 400;
    return sendJson(response, status, { error: status === 413 ? "That conversation is too long. Start a new chat." : "The message could not be read." });
  }

  if (!await checkRecaptcha(request, response, body)) return;
  const messages = Array.isArray(body?.messages) ? body.messages.slice(-20) : [];
  const input = messages
    .filter(message => ["user", "assistant"].includes(message?.role) && typeof message.content === "string")
    .map(message => ({ role: message.role, content: message.content.trim().slice(0, 2_000) }))
    .filter(message => message.content);
  if (!input.length || input.at(-1).role !== "user") {
    return sendJson(response, 400, { error: "Type a question before sending." });
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const searchContext = formatSiteSearchContext(body?.siteSearch);
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: "You are the TREKKING website assistant. Answer questions clearly and helpfully, including general questions, with a special focus on Himalayan travel and the journeys on this site. The site features Sandakphu, Darjeeling, Sikkim, Kashmir, and Himachal journeys. Visitors can submit booking and trip enquiries; these are requests, not confirmed bookings. Payments are available only where the site explicitly offers a configured deposit. Never invent live availability, route conditions, exact current prices, booking confirmations, or discount eligibility; tell the visitor to confirm those details with the trip team. Do not ask for passwords, payment card details, or other sensitive information." + (searchContext ? "\n" + siteSearchInstruction : "") }]
        },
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
    const result = await upstream.json();
    if (!upstream.ok) {
      const providerStatus = typeof result?.error?.status === "string" ? result.error.status : "unknown";
      console.error("Gemini chat request failed:", upstream.status, providerStatus);
      if (upstream.status === 429) {
        return sendJson(response, 429, { error: "The free AI assistant has reached its current usage limit. Please try again later." });
      }
      if ([401, 403].includes(upstream.status)) {
        return sendJson(response, 502, { error: "Gemini rejected the API key or project. Check that GEMINI_API_KEY is correct in Netlify and that its Google project has Gemini API access." });
      }
      if (upstream.status === 404) {
        return sendJson(response, 502, { error: "The Gemini model is unavailable. In Netlify, remove GEMINI_MODEL or set it to gemini-3.5-flash-lite, then redeploy." });
      }
      if (upstream.status === 400) {
        return sendJson(response, 502, { error: "Gemini rejected the chat request. Check the Gemini API settings and try again." });
      }
      return sendJson(response, 502, { error: "I couldn’t get an answer just now. Please try again in a moment." });
    }
    const answer = Array.isArray(result?.candidates?.[0]?.content?.parts)
      ? result.candidates[0].content.parts.map(part => typeof part.text === "string" ? part.text : "").join("").trim()
      : "";
    if (!answer) return sendJson(response, 502, { error: "I didn’t get a response. Please try asking another way." });
    return sendJson(response, 200, { answer });
  } catch (error) {
    console.error("AI chat service error:", error.name || "Error");
    return sendJson(response, 502, { error: "The assistant is temporarily unavailable. Please try again." });
  }
}

async function handleSiteContent(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET to read site content." });
  if (!firestore) return sendJson(response, 404, { error: "Firebase site content is not available." });
  try {
    const snapshot = await firestore.collection("siteContent").doc("public").get();
    if (!snapshot.exists) return sendJson(response, 404, { error: "Firebase site content has not been migrated yet." });
    return sendJson(response, 200, { content: snapshot.data() });
  } catch (error) {
    console.error("Site content read failed:", error.code || error.name || "Error");
    return sendJson(response, 503, { error: "Firebase site content could not be loaded." });
  }
}

async function handleInquiry(request, response, type, isJourneyEnquiry = false) {
  if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST to submit this form." });
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  if (!allowRequest(request)) return sendJson(response, 429, { error: "Please wait a moment before submitting again." });
  const user = type === "booking" ? await currentUser(request) : null;
  if (type === "booking" && !user) return sendJson(response, 401, { error: "Sign in before submitting a booking request." });
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "The form could not be read." }); }
  if (!await checkRecaptcha(request, response, body)) return;
  const name = type === "booking" ? cleanText(user.name, 120) : cleanText(body.name, 120).trim();
  const email = contactEmail(type === "booking" ? user.email : body.email);
  if (name.length < 2 || !email) {
    return sendJson(response, 400, { error: "Enter a valid name and email address." });
  }
  const allowedTypes = new Set(["booking", "planner", "contact"]);
  if (!allowedTypes.has(type)) return sendJson(response, 404, { error: "Form not found." });
  const payload = {
    name: type === "booking" ? user.name : name,
    email: type === "booking" ? user.email : email,
    phone: cleanText(body.phone, 40),
    message: cleanText(body.message, 2_000)
  };
  if (isJourneyEnquiry) {
    const enquiry = validateJourneyEnquiry(body);
    if (enquiry.error) return sendJson(response, 400, { error: enquiry.error });
    const content = firestore ? (await firestore.collection("siteContent").doc("public").get()).data() : null;
    const target = resolveJourneyEnquiry(enquiry.kind, enquiry.slug, content, tripCatalog);
    if (!target) return sendJson(response, 400, { error: "That journey or destination is no longer available." });
    Object.assign(payload, enquiry.fields, target);
  } else if (type === "booking") {
    payload.userId = user.id;
    payload.trip = cleanText(body.trip, 160);
    payload.tripName = Object.hasOwn(tripCatalog, payload.trip) ? tripCatalog[payload.trip] : "";
    payload.date = cleanText(body.date, 40);
    payload.guests = cleanText(body.guests, 40);
    if (!payload.tripName) return sendJson(response, 400, { error: "Choose a valid journey before submitting." });
  } else if (type === "planner") {
    payload.place = cleanText(body.place, 100);
    payload.style = cleanText(body.style, 100);
    payload.dates = cleanText(body.dates, 100);
    payload.people = cleanText(body.people, 40);
    if (!payload.place || !payload.style) return sendJson(response, 400, { error: "Choose a destination and travel style." });
  } else {
    if (body.consent !== true) return sendJson(response, 400, { error: "Agree to the privacy policy before submitting." });
    payload.interest = cleanText(body.interest, 120);
    if (payload.message.length < 5) return sendJson(response, 400, { error: "Add a short message before submitting." });
  }
  try {
    const record = await storeInquiry(type, payload);
    return sendJson(response, 201, { reference: record.id, status: "received", message: "Your request was saved. It is not a confirmed booking." });
  } catch (error) {
    console.error("Inquiry storage failed:", error.code || error.name || "Error");
    return sendJson(response, 500, { error: "We couldn’t save your request. Please try again." });
  }
}

async function handleNewsletterSignup(request, response) {
  if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST to sign up for the newsletter." });
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  if (!allowRequest(request)) return sendJson(response, 429, { error: "Please wait a moment before trying again." });
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "The signup could not be read." }); }
  if (!await checkRecaptcha(request, response, body)) return;
  const email = contactEmail(body.email);
  if (!email) return sendJson(response, 400, { error: "Enter a valid email address." });
  await updateStore(store => {
    if (store.inquiries.some(inquiry => inquiry.type === "newsletter" && inquiry.email === email)) return;
    const id = `NEWS-${randomBytes(8).toString("hex").toUpperCase()}`;
    store.inquiries.push({ id, type: "newsletter", status: "subscribed", name: "", email, createdAt: new Date().toISOString() });
  });
  return sendJson(response, 200, { status: "subscribed" });
}

async function requireEmailProof(email, scope, body, response) {
  const proof = await emailProof(process.env, email, scope, body, {
    save: (key, hash) => updateStore(store => {
      const now = Date.now();
      store.emailCodes = (store.emailCodes || []).filter(item => item.expires > now);
      const id = createHash("sha256").update(key).digest("hex");
      const existing = store.emailCodes.find(item => item.id === id);
      if (existing && existing.expires > now + 540000) return false;
      if (existing) Object.assign(existing, { hash, expires: now + 600000 });
      else store.emailCodes.push({ id, hash, expires: now + 600000 });
      return true;
    }),
    consume: (key, hash) => updateStore(store => {
      const id = createHash("sha256").update(key).digest("hex");
      const index = (store.emailCodes || []).findIndex(item => item.id === id && item.hash === hash && item.expires > Date.now());
      if (index < 0) return false;
      store.emailCodes.splice(index, 1);
      return true;
    })
  });
  if (proof) sendJson(response, proof.status, proof);
  return Boolean(proof);
}

async function handleAuth(request, response, action) {
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  if (action === "me" && request.method === "GET") {
    return sendJson(response, 200, { user: await currentUser(request) });
  }
  if (!allowAuthRequest(request)) return sendJson(response, 429, { error: "Too many sign-in attempts. Please wait one minute." });
  if (action === "forgot-password" && request.method === "POST") return handleForgotPassword(request, response);
  if (action === "reset-password" && request.method === "POST") return handleResetPassword(request, response);
  if (action === "logout" && request.method === "POST") {
    const token = parseCookies(request).trekking_session;
    if (token) {
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await updateStore(store => { store.sessions = store.sessions.filter(item => item.tokenHash !== tokenHash); });
    }
    clearSessionCookie(response);
    return sendJson(response, 200, { user: null });
  }
  if (action === "register" && request.method === "POST") {
    return sendJson(response, 405, { error: "Use a connected sign-in provider to create your account." });
  }
  if (!["login", "change-email", "setup-password"].includes(action) || request.method !== "POST") {
    return sendJson(response, 405, { error: "Unsupported account action." });
  }
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "The account details could not be read." }); }
  if (action !== "setup-password" && !await checkRecaptcha(request, response, body)) return;
  if (action === "setup-password") {
    const member = await currentUser(request);
    if (!member?.canSetPassword) return sendJson(response, 403, { error: "A verified sign-in and an account without a password are required." });
    const name = cleanText(body.name, 120);
    const password = typeof body.password === "string" ? body.password : "";
    if (name.length < 2 || password.length < 12 || password.length > 128) {
      return sendJson(response, 400, { error: "Enter a username and a password between 12 and 128 characters." });
    }
    const salt = randomBytes(16).toString("hex");
    const passwordHash = (await scrypt(password, salt, 64)).toString("hex");
    const sessionHash = createHash("sha256").update(parseCookies(request).trekking_session).digest("hex");
    const updated = await updateStore(store => {
      const user = store.users.find(item => item.id === member.id && item.email === member.email);
      const session = store.sessions.find(item => item.tokenHash === sessionHash && item.userId === member.id);
      if (!user || user.passwordHash || !session?.emailVerified || session.expiresAt <= Date.now() || session.providerEmail !== user.email) return null;
      Object.assign(user, { name, salt, passwordHash });
      return { ...member, name, canSetPassword: false };
    });
    return updated
      ? sendJson(response, 200, { user: updated })
      : sendJson(response, 409, { error: "Account access changed. Sign in with Google and try again." });
  }
  const email = accountEmail(body.email);
  if (action === "change-email") {
    const member = await currentUser(request);
    if (!member) return sendJson(response, 401, { error: "Sign in to change your email." });
    if (!email || email === member.email) return sendJson(response, 400, { error: "Enter a different, valid email address." });
    if ((await readStore()).users.some(item => item.email === email)) return sendJson(response, 409, { error: "That email is already registered." });
    if (await requireEmailProof(email, `change:${member.id}:${member.email}`, body, response)) return;
    const sessionHash = createHash("sha256").update(parseCookies(request).trekking_session).digest("hex");
    const changed = await updateStore(store => {
      const user = store.users.find(item => item.id === member.id && item.email === member.email);
      if (!user || store.users.some(item => item.email === email)) return null;
      user.email = email;
      user.emailVerified = true;
      user.emailChanged = true;
      store.passwordResets = store.passwordResets.filter(item => item.userId !== user.id);
      store.sessions = store.sessions.filter(item => item.userId !== user.id || item.tokenHash === sessionHash);
      return sessionAccount(user, false);
    });
    return changed ? sendJson(response, 200, { user: changed }) : sendJson(response, 409, { error: "Account details changed. Please try again." });
  }
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 128) {
    return sendJson(response, 400, { error: "Use a valid email and a password between 12 and 128 characters." });
  }
  const store = await readStore();
  let user = store.users.find(item => item.email === email);
  const passwordAccount = Boolean(user?.salt && user?.passwordHash);
  const salt = passwordAccount ? user.salt : "00000000000000000000000000000000";
  const candidate = Buffer.from(await scrypt(password, salt, 64));
  const expected = passwordAccount ? Buffer.from(user.passwordHash, "hex") : Buffer.alloc(64);
  if (!passwordAccount || !timingSafeEqual(candidate, expected)) return sendJson(response, 401, { error: "Email or password is incorrect." });
  if (!verifiedAccount(user)) {
    if (await requireEmailProof(email, `login:${user.id}`, body, response)) return;
    user = await updateStore(current => {
      const account = current.users.find(item => item.id === user.id && item.email === email && item.passwordHash === user.passwordHash);
      if (!account) return null;
      account.emailVerified = true;
      return account;
    });
    if (!user) return sendJson(response, 409, { error: "Account details changed. Please sign in again." });
  }
  let publicUser;
  try { publicUser = await createSession(user, response); }
  catch (error) {
    console.error("Session storage failed:", error.code || error.name || "Error");
    return sendJson(response, 500, { error: "Your account is ready, but sign-in could not be completed. Please try again." });
  }
  return publicUser
    ? sendJson(response, 200, { user: publicUser })
    : sendJson(response, 409, { error: "Account details changed. Please sign in again." });
}

async function sendPasswordResetEmail(email, resetUrl) {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) throw new Error("email_provider_not_configured");
  const upstream = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [email],
      subject: "Reset your TREKKING password",
      text: `Use this link to choose a new password. It expires in 30 minutes: ${resetUrl}`,
      html: `<p>We received a request to reset your TREKKING password.</p><p><a href="${resetUrl}">Choose a new password</a></p><p>This link expires in 30 minutes. If you did not request this, you can ignore this email.</p>`
    }),
    signal: AbortSignal.timeout(15_000)
  });
  if (!upstream.ok) throw new Error("reset_email_send_failed");
}

async function handleForgotPassword(request, response) {
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    return sendJson(response, 503, { error: "Password reset email is not configured yet. Please contact the site administrator." });
  }
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "The email address could not be read." }); }
  if (!await checkRecaptcha(request, response, body)) return;
  const email = contactEmail(body.email);
  if (!email) return sendJson(response, 400, { error: "Enter a valid email address." });
  const store = await readStore();
  const user = store.users.find(item => item.email === email);
  if (user && allowAuthRequest(request, `password-reset-email:${user.id}`, 60_000, 1)) {
    const token = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = Date.now() + 30 * 60 * 1000;
    await updateStore(current => {
      current.passwordResets = current.passwordResets.filter(item => item.userId !== user.id && item.expiresAt > Date.now());
      if (current.users.some(item => item.id === user.id && item.email === email)) current.passwordResets.push({ tokenHash, userId: user.id, expiresAt });
    });
    try {
      const configuredBaseUrl = process.env.APP_BASE_URL || (process.env.NODE_ENV === "production" ? "" : `http://${request.headers.host || "localhost:3000"}`);
      if (!configuredBaseUrl) throw new Error("app_base_url_not_configured");
      const parsedBaseUrl = new URL(configuredBaseUrl);
      if (!/^https?:$/.test(parsedBaseUrl.protocol)) throw new Error("invalid_app_base_url");
      const baseUrl = parsedBaseUrl.origin;
      const resetUrl = `${baseUrl}/reset-password.html#token=${encodeURIComponent(token)}`;
      await sendPasswordResetEmail(email, resetUrl);
    } catch (error) {
      await updateStore(current => { current.passwordResets = current.passwordResets.filter(item => item.tokenHash !== tokenHash); });
      console.error("Password reset email failed:", error.name || "Error");
      return sendJson(response, 200, { message: "If an account exists for that email, a password reset link has been sent." });
    }
  }
  return sendJson(response, 200, { message: "If an account exists for that email, a password reset link has been sent." });
}

async function handleResetPassword(request, response) {
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "The reset details could not be read." }); }
  if (!await checkRecaptcha(request, response, body)) return;
  const token = typeof body.token === "string" ? body.token : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[\w-]{43}$/.test(token) || password.length < 12 || password.length > 128) {
    return sendJson(response, 400, { error: "Use a reset link and a password between 12 and 128 characters." });
  }
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const store = await readStore();
  const reset = store.passwordResets.find(item => item.tokenHash === tokenHash && item.expiresAt > Date.now());
  if (!reset) return sendJson(response, 400, { error: "This reset link is invalid or expired. Request a new one." });
  const salt = randomBytes(16).toString("hex");
  const passwordHash = (await scrypt(password, salt, 64)).toString("hex");
  await updateStore(current => {
    const activeReset = current.passwordResets.find(item => item.tokenHash === tokenHash && item.expiresAt > Date.now());
    if (!activeReset) return;
    const user = current.users.find(item => item.id === activeReset.userId);
    if (!user) return;
    user.salt = salt;
    user.passwordHash = passwordHash;
    current.passwordResets = current.passwordResets.filter(item => item.userId !== user.id);
    current.sessions = current.sessions.filter(item => item.userId !== user.id);
  });
  const updated = await readStore();
  if (updated.users.find(item => item.id === reset.userId)?.passwordHash !== passwordHash) {
    return sendJson(response, 400, { error: "This reset link is invalid or expired. Request a new one." });
  }
  return sendJson(response, 200, { message: "Your password has been updated. Sign in with your new password." });
}

async function handleAccountRequests(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET to read your trip requests." });
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  const user = await currentUser(request);
  if (!user) return sendJson(response, 401, { error: "Sign in to view your trip requests." });
  const inquiries = await readInquiries();
  const owned = inquiries.filter(item => ["booking", "planner", "contact"].includes(item.type)
    && (item.userId ? item.userId === user.id : item.email?.toLowerCase() === user.email.toLowerCase()));
  const format = item => accountRequest({
    reference: item.id,
    type: item.type,
    status: item.status,
    paymentStatus: item.paymentStatus || "unpaid",
    trip: item.tripName || item.trip || item.place || item.interest,
    date: item.date || item.dates || "",
    reviewedAt: item.reviewedAt || ""
  });
  const requests = owned.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20).map(format);
  const decisions = owned.filter(item => ["accepted", "rejected"].includes(item.status))
    .sort((a, b) => (b.reviewedAt || b.createdAt).localeCompare(a.reviewedAt || a.createdAt)).slice(0, 20).map(format);
  return sendJson(response, 200, { requests, decisions });
}

async function requireAdmin(request, response) {
  if (!sameOrigin(request)) {
    sendJson(response, 403, { error: "This request could not be verified." });
    return null;
  }
  const user = await currentUser(request);
  if (!user) {
    sendJson(response, 401, { error: "Sign in with your admin account to continue." });
    return null;
  }
  const configuredAdminEmails = adminEmails();
  if (!configuredAdminEmails.length) {
    sendJson(response, 503, { error: "Admin access is not configured. Add your sign-in email to ADMIN_EMAILS in Netlify, then redeploy." });
    return null;
  }
  if (!configuredAdminEmails.includes(user.email.toLowerCase())) {
    sendJson(response, 403, { error: "This account is not an admin. Add this sign-in email to Netlify’s ADMIN_EMAILS variable, or sign in with an authorized admin account." });
    return null;
  }
  if (process.env.NODE_ENV === "production" && !user.providerVerified) {
    sendJson(response, 403, { error: "Sign in with a verified Google or Apple account to access the admin workspace." });
    return null;
  }
  return user;
}

async function handleAdminInquiries(request, response) {
  const admin = await requireAdmin(request, response);
  if (!admin) return;
  if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET to view submitted forms." });
  const inquiries = (await readInquiries())
    .slice()
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .map(({ id, userId, ...inquiry }) => ({ reference: id, ...inquiry }));
  return sendJson(response, 200, { inquiries });
}

async function handleSitePromotion(request, response, admin) {
  if (admin) {
    if (request.method !== "GET" && (!request.headers.origin || !sameOrigin(request))) {
      return sendJson(response, 403, { error: "This request could not be verified." });
    }
    if (!await requireAdmin(request, response)) return;
  }
  const document = firestore?.collection("appMetadata").doc("sitePromotion");
  const result = await sitePromotionResponse(request.method, admin, {
    async read() {
      if (document) {
        const promotion = (await document.get()).data();
        return promotion?.kind ? promotion : null;
      }
      return (await readStore()).sitePromotion ?? null;
    },
    publish(promotion) {
      const data = { ...promotion, published: true };
      if (document) return document.set(data);
      return updateStore(store => { store.sitePromotion = data; });
    },
    unpublish() {
      if (document) return document.set({ published: false }, { merge: true });
      return updateStore(store => {
        if (store.sitePromotion) store.sitePromotion.published = false;
      });
    },
    readBody: () => readJson(request, 4096)
  }, featureEnabled("AI_OFFER_THEMES", siteFeatures) && featureEnabled("OFFER_ANIMATIONS", siteFeatures) ? process.env : {});
  response.writeHead(result.status, Object.fromEntries(result.headers));
  response.end(await result.text());
}

async function handleAdminInquiryAction(request, response, reference) {
  const admin = await requireAdmin(request, response);
  if (!admin) return;
  if (request.method !== "PATCH") return sendJson(response, 405, { error: "Use PATCH to update a submitted form." });
  let body;
  try { body = await readJson(request, 2_000); } catch { return sendJson(response, 400, { error: "The review action could not be read." }); }
  const status = body?.status;
  if (!new Set(["accepted", "rejected"]).has(status)) {
    return sendJson(response, 400, { error: "Choose accept or reject for this submission." });
  }
  let updated = null;
  await updateStore(store => {
    const inquiry = store.inquiries.find(item => item.id === reference && item.type !== "newsletter");
    if (!inquiry) return;
    if (inquiry.status !== status && body.resend !== true) {
      inquiry.status = status;
      inquiry.reviewedAt = new Date().toISOString();
      inquiry.reviewedBy = admin.email;
    }
    updated = { reference: inquiry.id, status: inquiry.status, reviewedAt: inquiry.reviewedAt };
  });
  if (!updated) return sendJson(response, 404, { error: "Submitted form not found." });
  if (updated.status !== status) return sendJson(response, 409, { error: "This decision changed. Refresh the submission before trying again." });
  if (body.resend === true) updated.notificationMessage = "Decision already saved. Email delivery is unavailable.";
  return sendJson(response, 200, updated);
}

function razorpaySettings() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return null;
  const expectedPrefix = process.env.RAZORPAY_MODE === "live" ? "rzp_live_" : "rzp_test_";
  if (!process.env.RAZORPAY_KEY_ID.startsWith(expectedPrefix)) return null;
  try {
    return {
      keyId: process.env.RAZORPAY_KEY_ID,
      keySecret: process.env.RAZORPAY_KEY_SECRET,
      deposits: JSON.parse(process.env.RAZORPAY_BOOKING_DEPOSITS_INR || "{}")
    };
  } catch {
    return null;
  }
}

async function handleCreatePaymentOrder(request, response) {
  if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST to create a payment order." });
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  if (!allowRequest(request)) return sendJson(response, 429, { error: "Please wait before trying payment again." });
  const settings = razorpaySettings();
  if (!settings) return sendJson(response, 503, { error: "Razorpay test keys and approved trip deposit amounts are not configured." });
  const user = await currentUser(request);
  if (!user) return sendJson(response, 401, { error: "Sign in to pay a booking deposit." });
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "Payment details could not be read." }); }
  const reference = cleanText(body.reference, 48);
  const store = await readStore();
  const booking = store.inquiries.find(item => item.type === "booking" && item.id === reference
    && bookingOwnedBy(item, user));
  if (!booking) return sendJson(response, 404, { error: "Booking request not found." });
  if (booking.paymentStatus === "paid" || booking.status === "rejected") {
    return sendJson(response, 409, { error: "A deposit is no longer due for this booking request." });
  }
  const amountInr = Number(settings.deposits[booking.trip]);
  const amount = Math.round(amountInr * 100);
  if (!Number.isSafeInteger(amountInr) || amount < 100 || amount > 200_000_000) {
    return sendJson(response, 503, { error: "An approved deposit amount is not configured for this journey." });
  }
  try {
    const auth = Buffer.from(`${settings.keyId}:${settings.keySecret}`).toString("base64");
    const upstream = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount, currency: "INR", receipt: reference.slice(-40), notes: { booking_reference: reference, trip: booking.trip } }),
      signal: AbortSignal.timeout(20_000)
    });
    const order = await upstream.json();
    if (!upstream.ok || typeof order.id !== "string") {
      console.error("Razorpay order creation failed:", upstream.status);
      return sendJson(response, 502, { error: "Razorpay could not start checkout. Your booking request is saved." });
    }
    await updateStore(current => {
      current.payments ||= [];
      current.payments.push({ orderId: order.id, bookingReference: reference, amount, currency: "INR", status: "created", createdAt: new Date().toISOString() });
    });
    return sendJson(response, 201, { key: settings.keyId, orderId: order.id, amount, currency: "INR", name: booking.name, email: booking.email, trip: booking.tripName || booking.trip, reference });
  } catch (error) {
    console.error("Razorpay service error:", error.name || "Error");
    return sendJson(response, 502, { error: "Razorpay is temporarily unavailable. Your booking request is saved." });
  }
}

async function handlePaymentConfig(request, response, url) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET to read payment availability." });
  const settings = razorpaySettings();
  const trip = cleanText(url.searchParams.get("trip"), 80);
  const amount = Number(settings?.deposits?.[trip]);
  const enabled = Boolean(settings && Object.hasOwn(tripCatalog, trip) && Number.isSafeInteger(amount) && amount > 0 && amount <= 2_000_000);
  return sendJson(response, 200, { enabled, amountInr: enabled ? amount : null, currency: "INR" });
}

async function handleVerifyPayment(request, response) {
  if (request.method !== "POST") return sendJson(response, 405, { error: "Use POST to verify a payment." });
  if (!sameOrigin(request)) return sendJson(response, 403, { error: "This request could not be verified." });
  const user = await currentUser(request);
  if (!user) return sendJson(response, 401, { error: "Sign in to verify your booking deposit." });
  if (!allowRequest(request)) return sendJson(response, 429, { error: "Please wait before verifying payment again." });
  let body;
  try { body = await readJson(request); } catch { return sendJson(response, 400, { error: "Payment response could not be read." }); }
  const orderId = cleanText(body.orderId, 80);
  const paymentId = cleanText(body.paymentId, 80);
  const signature = cleanText(body.signature, 128);
  const reference = cleanText(body.reference, 48);
  const settings = razorpaySettings();
  if (!settings || !orderId || !paymentId || !/^[a-f0-9]{64}$/i.test(signature)) return sendJson(response, 400, { error: "Payment response is incomplete." });
  const expected = createHmac("sha256", settings.keySecret).update(`${orderId}|${paymentId}`).digest();
  const received = Buffer.from(signature, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return sendJson(response, 400, { error: "Payment signature verification failed." });
  const store = await readStore();
  const booking = store.inquiries.find(item => item.id === reference && item.type === "booking");
  const payment = store.payments?.find(item => item.orderId === orderId && item.bookingReference === reference);
  if (!payment || !bookingOwnedBy(booking, user)) return sendJson(response, 404, { error: "Payment order was not found for this booking." });
  try {
    const auth = Buffer.from(`${settings.keyId}:${settings.keySecret}`).toString("base64");
    const upstream = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(15_000)
    });
    const providerPayment = await upstream.json();
    if (!upstream.ok || providerPayment.order_id !== orderId || providerPayment.amount !== payment.amount || providerPayment.currency !== "INR") {
      return sendJson(response, 400, { error: "The payment details did not match this booking." });
    }
    if (providerPayment.status !== "captured") return sendJson(response, 409, { error: "Payment is not captured yet. Please check again shortly." });
  } catch (error) {
    console.error("Razorpay payment status check failed:", error.name || "Error");
    return sendJson(response, 502, { error: "Payment signature received, but capture could not be confirmed yet. Please check again shortly." });
  }
  const verified = await updateStore(store => {
    const booking = store.inquiries.find(item => item.id === reference && item.type === "booking");
    if (!bookingOwnedBy(booking, user)) return false;
    const stored = store.payments.find(item => item.orderId === orderId);
    if (stored?.bookingReference !== reference) return false;
    if (stored.status === "paid") return stored.paymentId === paymentId;
    stored.status = "paid";
    stored.paymentId = paymentId;
    stored.paidAt = new Date().toISOString();
    booking.paymentStatus = "paid";
    return true;
  });
  if (!verified) return sendJson(response, 409, { error: "The payment order changed. Refresh the booking before retrying." });
  return sendJson(response, 200, { verified: true, reference });
}

async function handleBookingStatus(request, response, reference) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "Use GET to read a booking status." });
  const user = await currentUser(request);
  if (!user) return sendJson(response, 401, { error: "Sign in to view your booking status." });
  const store = await readStore();
  const booking = store.inquiries.find(item => item.type === "booking" && item.id === reference);
  const canPay = bookingOwnedBy(booking, user);
  if (!booking || (!canPay && !user.isAdmin)) return sendJson(response, 404, { error: "Booking request not found." });
  return sendJson(response, 200, { reference: booking.id, status: booking.status, paymentStatus: booking.paymentStatus || "unpaid", trip: booking.tripName || booking.trip, tripSlug: booking.trip, canPay });
}

function bookingOwnedBy(booking, user) {
  return Boolean(booking && (booking.userId ? booking.userId === user.id : booking.email === user.email));
}

async function readGalleryReactionRows(photos) {
  const store = await readStore();
  const people = new Map(store.users.map(({ id, name, avatarUrl }) => [id, { name, avatarUrl }]));
  return (store.galleryReactions || [])
    .filter(row => photos.includes(row.photo) && people.has(row.userId))
    .map(row => ({ ...row, ...people.get(row.userId) }))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt) || second.id.localeCompare(first.id));
}

async function handleGalleryReactions(request, response, url) {
  const result = await galleryReactionResponse({
    method: request.method,
    params: url.searchParams,
    sameOrigin: sameOrigin(request),
    readUser: () => currentUser(request),
    readBody: () => readJson(request, 4096),
    allowChange: userId => allowAuthRequest(request, `gallery-change:${userId}`, 60_000, 60),
    allowComment: userId => allowAuthRequest(request, `gallery-comment:${userId}`, 60_000, 8),
    storage: {
      async summary(photos, userId) {
        const rows = await readGalleryReactionRows(photos);
        const ranked = photos.flatMap(photo => ["like", "comment"].flatMap(kind => {
          const matches = rows.filter(row => row.photo === photo && row.kind === kind);
          const selected = matches.some(row => row.userId === userId);
          return matches.slice(0, galleryPreviewSize).map(row => ({ ...row, total: matches.length, selected }));
        }));
        return galleryReactionSummaries(photos, ranked);
      },
      async list(photo, kind, limit, offset) {
        const rows = await readGalleryReactionRows([photo]);
        return rows.filter(row => row.kind === kind).slice(offset, offset + limit);
      },
      change(userId, { photo, liked, body, commentId }) {
        return updateStore(store => {
          const rows = store.galleryReactions ||= [];
          const kind = typeof liked === "boolean" ? "like" : "comment";
          const id = kind === "like" ? crypto.randomUUID() : `${userId}:${commentId}`;
          const existing = kind === "like"
            ? rows.findIndex(row => row.photo === photo && row.userId === userId && row.kind === kind)
            : rows.findIndex(row => row.id === id);
          if (liked === false && existing >= 0) rows.splice(existing, 1);
          if (liked !== false && existing < 0) rows.push({ id, photo, kind, userId, body, createdAt: new Date().toISOString() });
        });
      },
      manageComment(userId, { photo, id, body, remove }) {
        return updateStore(store => {
          const rows = store.galleryReactions || [];
          const index = rows.findIndex(row => row.id === id && row.photo === photo && row.userId === userId && row.kind === "comment");
          if (index < 0) return false;
          if (remove) rows.splice(index, 1);
          else rows[index].body = body;
          return true;
        });
      }
    }
  });
  return sendJson(response, result.status, result.body);
}

async function handleRequest(request, response) {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const siteAsset = siteAssetName(url.pathname);
  if (disabledApiFeature(url, request.method, siteFeatures)) {
    return sendJson(response, 404, { error: "This feature is currently turned off." });
  }
  if (url.pathname === "/api/booking-map-config" && request.method === "GET") {
    return sendJson(response, 200, { key: process.env.GOOGLE_MAPS_BROWSER_KEY || "" });
  }
  if (url.pathname === "/api/shop/config" && request.method === "GET") return sendJson(response, 200, { mode: "unavailable" });
  if (url.pathname === "/api/destination-weather") {
    const weather = await handleDestinationWeather(request.method, url);
    response.writeHead(weather.status, Object.fromEntries(weather.headers));
    return response.end(await weather.text());
  }
  if (url.pathname.startsWith("/auth/")) return handleOAuthRequest(request, response, url);
  if (url.pathname === "/api/chat") return handleChat(request, response);
  if (url.pathname === "/api/message-drafts") {
    const drafts = await messageDraftResponse(request.method, sameOrigin(request), process.env);
    return sendJson(response, drafts.status, await drafts.json());
  }
  if (url.pathname === "/api/gallery-reactions") return handleGalleryReactions(request, response, url);
  if (url.pathname === "/api/site-content") return handleSiteContent(request, response);
  if (url.pathname === "/api/site-promotion" || url.pathname === "/api/admin/site-promotion") {
    return handleSitePromotion(request, response, url.pathname.startsWith("/api/admin/"));
  }
  if (url.pathname === "/api/bookings") return handleInquiry(request, response, "booking");
  if (url.pathname === "/api/inquiries/planner") return handleInquiry(request, response, "planner");
  if (url.pathname === "/api/inquiries/contact") return handleInquiry(request, response, "contact");
  if (url.pathname === "/api/inquiries/journey") return handleInquiry(request, response, "contact", true);
  if (url.pathname === "/api/newsletter") return handleNewsletterSignup(request, response);
  if (url.pathname === "/api/admin/inquiries") return handleAdminInquiries(request, response);
  if (url.pathname.startsWith("/api/admin/inquiries/")) {
    return handleAdminInquiryAction(request, response, decodeURIComponent(url.pathname.slice("/api/admin/inquiries/".length)));
  }
  if (url.pathname === "/api/payments/create-order") return handleCreatePaymentOrder(request, response);
  if (url.pathname === "/api/payments/config") return handlePaymentConfig(request, response, url);
  if (url.pathname === "/api/payments/verify") return handleVerifyPayment(request, response);
  if (url.pathname.startsWith("/api/bookings/")) return handleBookingStatus(request, response, decodeURIComponent(url.pathname.slice("/api/bookings/".length)));
  if (url.pathname === "/api/auth/providers" && request.method === "GET") {
    return sendJson(response, 200, { providers: {
      google: featureEnabled("GOOGLE_SIGN_IN", siteFeatures) && oauthProviderReady("google"),
      apple: featureEnabled("APPLE_SIGN_IN", siteFeatures) && oauthProviderReady("apple")
    } });
  }
  if (url.pathname === "/api/account/requests") return handleAccountRequests(request, response);
  if (url.pathname.startsWith("/api/auth/")) return handleAuth(request, response, url.pathname.slice("/api/auth/".length));
  if (url.pathname === "/api/travel-photos" || url.pathname.startsWith("/api/travel-photos/")
    || url.pathname === "/api/admin/travel-photos" || url.pathname.startsWith("/api/admin/travel-photos/")) {
    if (!await currentUser(request)) return sendJson(response, 401, { error: "Sign in to view or share travel photos." });
    return sendJson(response, 503, { error: "Community photos require the Cloudflare service." });
  }
  if (!siteAsset && url.pathname.startsWith("/api/")) return sendJson(response, 404, { error: "This service is unavailable." });
  if (!["GET", "HEAD"].includes(request.method || "")) return sendJson(response, 405, { error: "Method not allowed." });

  let pathname;
  try { pathname = siteAsset ? `/images/${siteAsset}` : decodeURIComponent(url.pathname); } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }
  const segments = pathname.split("/").filter(Boolean);
  if (segments.some(segment => segment.startsWith(".")) || ["data", "node_modules", "secrets"].includes(segments[0]) || /\.(?:p8|pem|key)$/i.test(pathname)) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Forbidden");
    return;
  }
  if (/^\/[a-z0-9-]+(?:\.html)?\/$/i.test(pathname)) {
    response.writeHead(308, { Location: `${pathname.slice(0, -1)}${url.search}` });
    response.end();
    return;
  }

  const page = pathname === "/" ? "/index.html" : /^\/[a-z0-9-]+$/i.test(pathname) ? `${pathname}.html` : pathname;
  if (page === "/admin.html" && (!featureEnabled("ADMIN_PANEL", siteFeatures) || !featureEnabled("ACCOUNTS", siteFeatures))) {
    response.writeHead(404);
    return response.end(request.method === "HEAD" ? undefined : "Site administration is currently turned off.");
  }
  const publicFile = /^\/[a-z0-9-]+\.html$/i.test(page)
    || ["/app.js", "/booking-map.js", "/booking-destinations.js", "/destination-weather.js", "/message-drafts.js", "/site-promotion.js", "/offer-themes.js", "/phone-input.js", "/support-chat.js", "/styles.css", "/shop.js", "/shop-catalog.js", "/shop.css", "/images/IMAGE-CREDITS.md"].includes(page)
    || /^\/vendor\/intl-tel-input\/(?:css\/intlTelInput\.min\.css|js\/intlTelInputWithUtils\.js|img\/flags(?:@2x)?\.webp)$/.test(page)
    || page === "/vendor/dompurify/purify.es.mjs"
    || /^\/vendor\/(?:bootstrap\/bootstrap(?:\.bundle\.min\.js|\.min\.css)|bootstrap-icons\/(?:bootstrap-icons\.min\.css|fonts\/bootstrap-icons\.woff2)|fonts\/(?:fonts\.css|(?:dm-sans|manrope)-latin(?:-ext)?\.woff2))$/.test(page)
    || /^\/images\/[a-z0-9_.-]+\.(?:avif|gif|jpe?g|png|svg|webp|ico|mp4)$/i.test(page);
  try {
    if (!publicFile) throw new Error("not_found");
    const filePath = path.join(root, page);
    const file = await readFile(filePath);
    let content = file;
    if (page === "/app.js") {
      bundledMedia ??= readBundledMedia(root);
      content = Buffer.from(configureBrowserApp(file.toString("utf8"), siteFeatures, bundledMedia));
    }
    const extension = path.extname(filePath).toLowerCase();
    const headers = {
      "Content-Type": mimeTypes[extension] || "application/octet-stream",
      "Content-Length": content.length,
      "X-Content-Type-Options": "nosniff"
    };
    if (siteAsset) headers["Cache-Control"] = "public, max-age=300";
    if (extension === ".mp4") {
      headers["Accept-Ranges"] = "bytes";
      const range = request.method === "GET" && /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
      if (range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, content.length - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(Number(range[2]), content.length - 1) : content.length - 1;
        if (start > end) {
          response.writeHead(416, { "Accept-Ranges": "bytes", "Content-Range": `bytes */${content.length}` });
          return response.end();
        }
        response.writeHead(206, {
          ...headers,
          "Content-Range": `bytes ${start}-${end}/${content.length}`,
          "Content-Length": end - start + 1
        });
        return response.end(content.subarray(start, end + 1));
      }
    }
    response.writeHead(200, headers);
    response.end(request.method === "HEAD" ? undefined : content);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    if (response.headersSent) return response.destroy();
    if (error instanceof URIError) return sendJson(response, 400, { error: "The request URL is invalid." });
    console.error("Request failed:", error.code || error.name || "Error");
    return sendJson(response, 500, { error: "This request could not be completed. Please try again." });
  });
});

const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "0.0.0.0";
async function initializeDataStore() {
  if (!firestore) {
    if (process.env.NODE_ENV === "production") throw new Error("FIREBASE_PROJECT_ID must identify the Firebase project in production.");
    return;
  }
  if (!dataStoreInitialization) dataStoreInitialization = (async () => {
    const markerRef = firestore.collection("appMetadata").doc("storeInitialized");
    const marker = await markerRef.get();
    if (!marker.exists) {
      let initialStore = { users: [], sessions: [], passwordResets: [], bookings: [], inquiries: [], payments: [] };
      try {
        initialStore = JSON.parse(await readFile(dataFile, "utf8"));
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      for (const [key, collection] of Object.entries(storeCollections)) {
        const keyField = storeKeyFields[key];
        const items = initialStore[key] || [];
        for (let offset = 0; offset < items.length; offset += 400) {
          const batch = firestore.batch();
          for (const item of items.slice(offset, offset + 400)) {
            batch.set(firestore.collection(collection).doc(String(item[keyField])), item);
          }
          if (items.length) await batch.commit();
        }
      }
      await markerRef.create({ createdAt: FieldValue.serverTimestamp() }).catch(async error => {
        if (error.code !== 6 && error.code !== "already-exists") throw error;
      });
      console.log("Initialized Firestore app data, importing any local data/site-data.json records.");
    }
  })();
  return dataStoreInitialization;
}

async function startServer() {
  await initializeDataStore();
  server.listen(port, host, () => console.log(`TREKKING site listening on ${host}:${port}`));
}

export { server, initializeDataStore };

const isDirectRun = Boolean(moduleUrl && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(moduleUrl));
if (isDirectRun) {
  startServer().catch(error => {
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  });
}
