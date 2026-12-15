import { gearProduct } from "../shop-catalog.js";
import { rateLimitReached, readCurrentUser } from "./auth.mjs";
import { readRequestJson } from "./request-input.mjs";

const pageSize = 8;
const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function shopReviews(request, env, url, productId) {
  if (!gearProduct(productId)) return json({ error: "Product not found." }, 404);
  if (!["GET", "POST"].includes(request.method)) return json({ error: "Review route not found." }, 405);

  const offset = url.searchParams.get("offset") ?? "0";
  if (!/^\d{1,9}$/.test(offset)) return json({ error: "Invalid review page." }, 400);
  const user = await readCurrentUser(request, env);
  if (request.method === "POST") {
    if (!user) return json({ error: "Sign in to write a review." }, 401);
    let input;
    try { input = await readRequestJson(request, 8192); }
    catch { return json({ error: "Enter a rating and review." }, 400); }
    const rating = input.rating;
    const body = typeof input.body === "string" ? input.body.replace(/\r\n?/g, "\n").trim() : "";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.length < 10 || body.length > 1200 || body.includes("\0")) {
      return json({ error: "Choose one to five stars and write a review of 10 to 1,200 characters." }, 400);
    }
    if (await rateLimitReached(env, `shop-review:${user.id}`, 60_000, 8)) {
      return json({ error: "Please wait a minute before saving another review." }, 429);
    }
    await env.DB.prepare(`INSERT INTO shop_product_reviews (product_id, user_id, rating, body, updated_at)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT(product_id, user_id) DO UPDATE SET
        rating = excluded.rating, body = excluded.body, updated_at = excluded.updated_at`)
      .bind(productId, user.id, rating, body, Date.now()).run();
  }

  const [summary, page, mine] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS count, AVG(rating) AS average FROM shop_product_reviews WHERE product_id = ?").bind(productId).first(),
    env.DB.prepare(`SELECT r.rating, r.body, r.updated_at AS updatedAt, u.name
      FROM shop_product_reviews r JOIN auth_users u ON u.id = r.user_id WHERE r.product_id = ?
      ORDER BY r.updated_at DESC, r.user_id LIMIT ? OFFSET ?`).bind(productId, pageSize + 1, Number(offset)).all(),
    user ? env.DB.prepare("SELECT rating, body FROM shop_product_reviews WHERE product_id = ? AND user_id = ?")
      .bind(productId, user.id).first() : null
  ]);
  return json({
    ...summary, mine, signedIn: Boolean(user),
    reviews: page.results.slice(0, pageSize).map(({ name, ...review }) => ({ ...review, name: name.trim().split(/\s+/)[0] || "Member" })),
    next: page.results.length > pageSize ? Number(offset) + pageSize : null
  });
}
