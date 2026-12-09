const kinds = new Set(["offer", "coupon", "announcement"]);

function parsePromotion(body) {
  if (!kinds.has(body?.kind)) throw new Error("Choose a banner type.");
  const promotion = { kind: body.kind };
  for (const [field, label, max] of [
    ["title", "Title", 70], ["message", "Message", 240], ["code", "Coupon code", 32],
    ["linkLabel", "Button text", 32], ["href", "Link", 500], ["expiresAt", "End time", 24]
  ]) {
    const input = body[field] ?? "";
    if (typeof input !== "string" || input.trim().length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
    promotion[field] = input.trim();
  }
  if (!promotion.title) throw new Error("Enter a title.");
  if ((promotion.kind === "coupon" || promotion.code) && !/^[a-z0-9_-]{1,32}$/i.test(promotion.code)) {
    throw new Error("Enter a coupon code using letters, numbers, hyphens, or underscores.");
  }
  if (Boolean(promotion.linkLabel) !== Boolean(promotion.href)) throw new Error("Enter both button text and a link.");
  if (promotion.href) {
    const href = promotion.href;
    if (/[\s\\\u0000-\u001f\u007f]/.test(href) || !/^(?:\/(?!\/)|https:\/\/)/i.test(href)) {
      throw new Error("Enter a site path such as /upcoming-departures or an HTTPS link.");
    }
    let url;
    try { url = new URL(href, "https://website.invalid"); } catch { /* Handled by the link validation below. */ }
    if (!url || url.username || url.password) throw new Error("Enter a valid link.");
  }
  if (promotion.expiresAt) {
    const expiry = Date.parse(promotion.expiresAt);
    if (!Number.isFinite(expiry) || new Date(expiry).toISOString() !== promotion.expiresAt || expiry <= Date.now()) {
      throw new Error("Choose a valid end date and time in the future.");
    }
  }
  return promotion;
}

export async function sitePromotionResponse(method, admin, storage) {
  const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
  const allowed = admin ? ["GET", "PUT", "PATCH"] : ["GET"];
  if (!allowed.includes(method)) {
    return Response.json({ error: "Method not allowed." }, { status: 405, headers: { Allow: allowed.join(", "), "Cache-Control": "no-store" } });
  }
  try {
    if (method === "PATCH") {
      await storage.unpublish();
      return json({ published: false });
    }
    if (method === "PUT") {
      let body;
      try { body = await storage.readBody(); } catch { return json({ error: "The banner update could not be read." }, 400); }
      let promotion;
      try { promotion = parsePromotion(body); } catch (error) { return json({ error: error.message }, 400); }
      await storage.publish(promotion);
      return json({ promotion: { ...promotion, published: true } });
    }
    const promotion = await storage.read();
    if (admin) return json({ promotion });
    if (!promotion?.published || (promotion.expiresAt && Date.parse(promotion.expiresAt) <= Date.now())) {
      return json({ promotion: null });
    }
    const { published, ...banner } = promotion;
    return json({ promotion: banner });
  } catch {
    return json({ error: "The site banner is temporarily unavailable." }, 503);
  }
}
