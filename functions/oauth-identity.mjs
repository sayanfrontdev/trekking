import { accountEmail } from "./email-verification.mjs";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const providers = {
  google: {
    tokenEndpoint: "https://oauth2.googleapis.com/token",
    keys: "https://www.googleapis.com/oauth2/v3/certs",
    issuers: ["https://accounts.google.com", "accounts.google.com"]
  },
  apple: {
    tokenEndpoint: "https://appleid.apple.com/auth/token",
    keys: "https://appleid.apple.com/auth/keys",
    issuers: ["https://appleid.apple.com"]
  }
};
const rsaSigning = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

export function googleAvatarUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "googleusercontent.com" || url.hostname.endsWith(".googleusercontent.com")) ? url.href : "";
  } catch { return ""; }
}

function decodeBase64Url(value) {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), character => character.charCodeAt(0));
}

export class OAuthExchangeError extends Error {
  constructor(status, reason) {
    super("The authorization code exchange failed");
    this.status = status;
    this.reason = reason;
  }
}

export async function exchangeOAuthIdentity(provider, { code, redirectUri, clientId, clientSecret, nonce }) {
  const { tokenEndpoint } = providers[provider];
  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code", code, redirect_uri: redirectUri,
      client_id: clientId, client_secret: clientSecret
    }),
    redirect: "manual",
    signal: AbortSignal.timeout(15_000)
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || typeof payload?.id_token !== "string") {
    const knownReasons = ["invalid_client", "invalid_grant", "invalid_request", "redirect_uri_mismatch", "unauthorized_client"];
    const reason = knownReasons.includes(payload?.error) ? payload.error : "unexpected_response";
    throw new OAuthExchangeError(response.status, reason);
  }
  return verifyOAuthIdentity(provider, payload.id_token, clientId, nonce);
}

async function verifyOAuthIdentity(provider, token, clientId, nonce) {
  const parts = typeof token === "string" && token.length <= 16_000 ? token.split(".") : [];
  if (parts.length !== 3 || !parts.every(part => /^[a-zA-Z0-9_-]+$/.test(part))) return null;
  const [encodedHeader, encodedClaims, encodedSignature] = parts;
  let header;
  let claims;
  let signature;
  try {
    header = JSON.parse(decoder.decode(decodeBase64Url(encodedHeader)));
    claims = JSON.parse(decoder.decode(decodeBase64Url(encodedClaims)));
    signature = decodeBase64Url(encodedSignature);
  } catch {
    return null;
  }
  const { keys, issuers } = providers[provider];
  if (header?.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) return null;
  if (claims?.aud !== clientId || !issuers.includes(claims.iss) || claims.nonce !== nonce) return null;
  if (!Number.isFinite(claims.exp) || claims.exp * 1000 <= Date.now()) return null;
  if (typeof claims.sub !== "string" || !claims.sub.trim()) return null;
  if (claims.email_verified !== true && claims.email_verified !== "true") return null;
  if (!accountEmail(claims.email)) return null;

  const response = await fetch(keys, { redirect: "manual", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error("oauth_public_keys_unavailable");
  const { keys: publicKeys } = await response.json();
  const jwk = publicKeys?.find(key => key.kid === header.kid && key.kty === "RSA" && (!key.alg || key.alg === "RS256"));
  if (!jwk) return null;
  const publicKey = await crypto.subtle.importKey("jwk", jwk, rsaSigning, false, ["verify"]);
  const verified = await crypto.subtle.verify(rsaSigning, publicKey, signature, encoder.encode(`${encodedHeader}.${encodedClaims}`));
  return verified ? claims : null;
}

export function oauthCookieName(provider) {
  return `trekking_oauth_${provider}`;
}

export function oauthStateCookie(provider, state, secure) {
  const sameSite = provider === "apple" ? "None" : "Lax";
  const secureAttribute = secure || provider === "apple" ? "; Secure" : "";
  return `${oauthCookieName(provider)}=${state}; Path=/auth/${provider}/callback; HttpOnly; Max-Age=600; SameSite=${sameSite}${secureAttribute}`;
}

export function oauthDisplayName(provider, claims, params) {
  if (provider === "google") return claims.name;
  try {
    const name = JSON.parse(params.get("user"))?.name;
    return [name?.firstName, name?.lastName].filter(part => typeof part === "string").join(" ");
  } catch {
    return "";
  }
}
