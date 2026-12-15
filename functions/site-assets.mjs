const mimeTypes = {
  avif: "image/avif",
  gif: "image/gif",
  ico: "image/x-icon",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
  mp4: "video/mp4"
};

export function siteAssetName(pathname) {
  const name = /^\/api\/site-assets\/([a-z0-9][a-z0-9_.-]{0,127})$/i.exec(pathname)?.[1];
  return name && Object.hasOwn(mimeTypes, name.split(".").at(-1).toLowerCase()) && name.includes(".") ? name : null;
}

export async function serveSiteAsset(request, name, { db, assets }) {
  if (!["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const headers = new Headers({
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=300",
    "X-Content-Type-Options": "nosniff"
  });
  let unavailable = false;
  if (db) {
    try {
      const { results = [] } = await db.prepare(
        "SELECT data FROM site_assets WHERE asset_key = ? ORDER BY chunk_index"
      ).bind(name).all();
      if (results.length) {
        const chunks = results.map(({ data }) => ArrayBuffer.isView(data)
          ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
          : new Uint8Array(data));
        const body = new Blob(chunks);
        headers.set("Content-Type", mimeTypes[name.split(".").at(-1).toLowerCase()]);
        headers.set("Content-Length", String(body.size));
        return new Response(request.method === "HEAD" ? null : body, { headers });
      }
    } catch (error) {
      unavailable = true;
      console.error("Site asset database unavailable", error.name);
    }
  }
  if (assets) {
    try {
      const bundled = await assets.fetch(new Request(new URL(`/images/${name}`, request.url), request));
      if (bundled.ok || bundled.status === 304 || bundled.status === 416) {
        const bundledHeaders = new Headers(bundled.headers);
        for (const [key, value] of headers) bundledHeaders.set(key, value);
        return new Response(bundled.body, { status: bundled.status, headers: bundledHeaders });
      }
      unavailable ||= bundled.status >= 500;
    } catch (error) {
      unavailable = true;
      console.error("Bundled site asset unavailable", error.name);
    }
  }
  headers.set("Cache-Control", "no-store");
  return new Response(null, { status: unavailable ? 503 : 404, headers });
}
