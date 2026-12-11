export class RequestBodyTooLarge extends Error {}

// Count the bytes actually received, including when Content-Length is omitted.
export async function readBody(request, maxBytes) {
  if (Number(request.headers.get("Content-Length")) > maxBytes) throw new RequestBodyTooLarge();
  if (!request.body) throw new Error("Missing request body");
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new RequestBodyTooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return new Blob(chunks);
}

export function hasJsonContentType(value) {
  return value?.split(";")[0].trim().toLowerCase() === "application/json";
}

export async function readRequestJson(request, maxBytes = 16_000) {
  if (!hasJsonContentType(request.headers.get("Content-Type"))) throw new Error("Expected application/json");
  const body = JSON.parse(await (await readBody(request, maxBytes)).text());
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected a JSON object");
  return body;
}

export async function readRequestForm(request, maxBytes) {
  const body = await readBody(request, maxBytes);
  return new Response(body, {
    headers: { "Content-Type": request.headers.get("Content-Type") || "" }
  }).formData();
}

export function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return origin === new URL(request.url).origin || (!origin && ["GET", "HEAD"].includes(request.method));
}

export function contactEmail(value) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  return email.length <= 254 && /^[^\s@\u0000-\u001f\u007f]+@[^\s@\u0000-\u001f\u007f]+\.[^\s@\u0000-\u001f\u007f]+$/.test(email) ? email : "";
}
