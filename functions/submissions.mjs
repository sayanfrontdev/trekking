import { ADMIN_EMAIL, matchesImageSignature, rateLimitReached, readCurrentUser } from "./auth.mjs";
import { verifyRecaptcha } from "./recaptcha.mjs";
import { resolveJourneyEnquiry, validateJourneyEnquiry } from "./journey-enquiry.mjs";
import { accountDecisionHub, accountRequest } from "./account-decisions.mjs";
import { featureEnabled } from "./site-feature-policy.mjs";

import { contactEmail, readRequestForm, readRequestJson, RequestBodyTooLarge, sameOrigin } from "./request-input.mjs";

export { ADMIN_EMAIL };
const tripNames = {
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

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function clean(value, limit = 500) {
  return typeof value === "string" ? value.trim().replace(/[\u0000-\u001f\u007f]/g, "").slice(0, limit) : "";
}

async function broadcastSubmissionUpdate(env) {
  if (!env.SUBMISSION_HUB) return;
  try {
    const id = env.SUBMISSION_HUB.idFromName("admin-submissions");
    await env.SUBMISSION_HUB.get(id).fetch("https://submission-hub/broadcast", { method: "POST" });
  } catch (error) {
    console.error("Admin live update broadcast failed", error.name || "Error");
  }
}

async function broadcastAccountDecision(env, userId, email) {
  if (!env.SUBMISSION_HUB || !featureEnabled("DECISION_NOTIFICATIONS") || !featureEnabled("LIVE_UPDATES")) return;
  try {
    const recipient = userId || (await env.DB.prepare("SELECT id FROM auth_users WHERE email = ? AND email_verified = 1")
      .bind(email).first())?.id;
    if (recipient) await accountDecisionHub(env, recipient).fetch("https://submission-hub/broadcast-decisions", { method: "POST" });
  } catch (error) {
    console.error("Account live update broadcast failed", error.name || "Error");
  }
}

function finishReviewInBackground(ctx, tasks) {
  const updates = Promise.all(tasks);
  if (ctx?.waitUntil) ctx.waitUntil(updates);
  else return updates;
}

async function currentAdmin(request, env) {
  const user = await readCurrentUser(request, env);
  if (!user) return { response: json({ error: "Sign in with the administrator account to continue." }, 401) };
  if (user.email.toLowerCase() !== ADMIN_EMAIL || !user.providerVerified) {
    return { response: json({ error: `Admin access is restricted to the verified ${ADMIN_EMAIL} account.` }, 403) };
  }
  return { user };
}

async function submitInquiry(request, env, type, isJourneyEnquiry = false) {
  if (request.method !== "POST") return json({ error: "Use POST to submit this form." }, 405);
  if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
  let body;
  try { body = await readRequestJson(request); } catch { return json({ error: "The form could not be read." }, 400); }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (await rateLimitReached(env, `inquiry:${type}:${ip}`, 60_000, 15)) {
    return json({ error: "Please wait a minute before submitting again." }, 429);
  }
  const captcha = await verifyRecaptcha(body.recaptchaToken, env.RECAPTCHA_API_KEY, request);
  if (!captcha.ok) return json({ error: captcha.error }, 400);
  const user = type === "booking" ? await readCurrentUser(request, env) : null;
  if (type === "booking" && !user) return json({ error: "Sign in before submitting a booking request." }, 401);
  const name = type === "booking" ? user.name : clean(body.name, 120).trim();
  const email = contactEmail(type === "booking" ? user.email : body.email);
  if (name.length < 2 || !email) return json({ error: "Enter a valid name and email address." }, 400);
  const record = {
    reference: `${type.toUpperCase()}-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`,
    type,
    userId: user?.id || null,
    name,
    email,
    phone: clean(body.phone, 40),
    message: clean(body.message, 2_000),
    trip: "",
    tripName: "",
    date: "",
    guests: "",
    place: "",
    style: "",
    dates: "",
    people: "",
    interest: "",
    createdAt: new Date().toISOString()
  };
  if (isJourneyEnquiry) {
    const enquiry = validateJourneyEnquiry(body);
    if (enquiry.error) return json({ error: enquiry.error }, 400);
    const row = await env.DB.prepare("SELECT content_json FROM site_content WHERE id = 'public'").first();
    const content = row ? JSON.parse(row.content_json) : null;
    const target = resolveJourneyEnquiry(enquiry.kind, enquiry.slug, content, tripNames);
    if (!target) return json({ error: "That journey or destination is no longer available." }, 400);
    Object.assign(record, enquiry.fields, target);
  } else if (type === "booking") {
    record.trip = clean(body.trip, 160);
    record.tripName = Object.hasOwn(tripNames, record.trip) ? tripNames[record.trip] : "";
    record.date = clean(body.date, 40);
    record.guests = clean(body.guests, 40);
    if (!record.tripName) return json({ error: "Choose a valid journey before submitting." }, 400);
  } else if (type === "planner") {
    record.place = clean(body.place, 100);
    record.style = clean(body.style, 100);
    record.dates = clean(body.dates, 100);
    record.people = clean(body.people, 40);
    if (!record.place || !record.style) return json({ error: "Choose a destination and travel style." }, 400);
  } else {
    if (body.consent !== true) return json({ error: "Agree to the privacy policy before submitting." }, 400);
    record.interest = clean(body.interest, 120);
    if (record.message.length < 5) return json({ error: "Add a short message before submitting." }, 400);
  }
  await env.DB.prepare(`INSERT INTO inquiries
    (reference, type, user_id, name, email, phone, message, trip, trip_name, date, guests,
     place, style, dates, people, interest, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(record.reference, type, record.userId, record.name, record.email, record.phone, record.message,
      record.trip, record.tripName, record.date, record.guests, record.place, record.style, record.dates,
      record.people, record.interest, record.createdAt).run();
  await broadcastSubmissionUpdate(env);
  return json({ reference: record.reference, status: "received", message: "Your request was saved. It is not a confirmed booking." }, 201);
}

async function subscribeNewsletter(request, env) {
  if (request.method !== "POST") return json({ error: "Use POST to sign up for the newsletter." }, 405);
  if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
  let body;
  try { body = await readRequestJson(request); } catch { return json({ error: "The signup could not be read." }, 400); }
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (await rateLimitReached(env, `newsletter:${ip}`, 60_000, 15)) {
    return json({ error: "Please wait a minute before submitting again." }, 429);
  }
  const captcha = await verifyRecaptcha(body.recaptchaToken, env.RECAPTCHA_API_KEY, request);
  if (!captcha.ok) return json({ error: captcha.error }, 400);
  const email = contactEmail(body.email);
  if (!email) return json({ error: "Enter a valid email address." }, 400);
  const reference = `NEWS-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
  const createdAt = new Date().toISOString();
  const insert = await env.DB.prepare(`INSERT INTO newsletter_subscribers (reference, email, created_at)
    VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING`).bind(reference, email, createdAt).run();
  if (insert.meta?.changes) await broadcastSubmissionUpdate(env);
  return json({ status: "subscribed" });
}

function bytesFromBlob(value) {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  return Uint8Array.from(value || []);
}

async function travelPhotoImage(request, env, id) {
  if (request.method !== "GET") return json({ error: "Use GET to view this photo." }, 405);
  const user = await readCurrentUser(request, env);
  if (!user) return json({ error: "Sign in to view community travel photos." }, 401);
  const row = await env.DB.prepare(`SELECT p.user_id, p.mime_type, p.data, p.status
    FROM community_travel_photos p WHERE p.id = ?`).bind(id).first();
  if (!row) return new Response("Photo not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const isAdmin = user.email.toLowerCase() === ADMIN_EMAIL && user.providerVerified;
  if (row.status !== "approved" && row.user_id !== user.id && !isAdmin) {
    return new Response("Photo not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const chunkResult = await env.DB.prepare("SELECT data FROM community_travel_photo_chunks WHERE photo_id = ? ORDER BY chunk_index")
    .bind(id).all();
  const chunks = (chunkResult.results || []).map(chunk => bytesFromBlob(chunk.data));
  const imageChunks = chunks.length ? chunks : [bytesFromBlob(row.data)];
  const imageBytes = new Uint8Array(imageChunks.reduce((total, chunk) => total + chunk.byteLength, 0));
  let imageOffset = 0;
  for (const chunk of imageChunks) { imageBytes.set(chunk, imageOffset); imageOffset += chunk.byteLength; }
  return new Response(imageBytes, { headers: {
    "Content-Type": row.mime_type,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline"
  } });
}

async function userTravelPhotos(request, env) {
  const user = await readCurrentUser(request, env);
  if (!user) return json({ error: "Sign in to view or share travel photos." }, 401);
  if (request.method === "GET") {
    const result = await env.DB.prepare(`SELECT p.id, p.user_id, p.caption, p.location, p.status, p.created_at, u.name AS uploader_name
      FROM community_travel_photos p JOIN auth_users u ON u.id = p.user_id
      WHERE p.status = 'approved' OR p.user_id = ?
      ORDER BY CASE WHEN p.status = 'approved' THEN 0 ELSE 1 END, p.created_at DESC LIMIT 250`)
      .bind(user.id).all();
    return json({ photos: (result.results || []).map(row => ({
      id: row.id,
      owner: row.user_id === user.id,
      caption: row.caption,
      location: row.location,
      status: row.status,
      createdAt: row.created_at,
      uploaderName: row.uploader_name,
      imageUrl: `/api/travel-photos/${encodeURIComponent(row.id)}/image`
    })) });
  }
  if (request.method === "DELETE") {
    if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
    const id = decodeURIComponent(new URL(request.url).pathname.split("/").at(-1));
    const result = await env.DB.prepare("DELETE FROM community_travel_photos WHERE id = ? AND user_id = ?")
      .bind(id, user.id).run();
    if (!result.meta?.changes) return json({ error: "You can delete only your own photo." }, 404);
    await broadcastSubmissionUpdate(env);
    return json({ deleted: true, id });
  }
  if (request.method !== "POST") return json({ error: "Use POST to upload a photo." }, 405);
  if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
  const maxPhotoBytes = 5 * 1024 * 1024;
  if (await rateLimitReached(env, `community-photo:${user.id}`, 60_000, 8)) {
    return json({ error: "Wait a minute before uploading another photo." }, 429);
  }
  let form;
  try { form = await readRequestForm(request, maxPhotoBytes + 250_000); }
  catch (error) {
    if (error instanceof RequestBodyTooLarge) return json({ error: "Choose an image no larger than 5 MB." }, 413);
    return json({ error: "The photo upload could not be read." }, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size < 1 || file.size > maxPhotoBytes) return json({ error: "Choose an image no larger than 5 MB." }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesImageSignature(bytes, file.type)) return json({ error: "Upload a valid JPG, PNG, or WebP image." }, 415);
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const insertPhoto = env.DB.prepare(`INSERT INTO community_travel_photos
    (id, user_id, caption, location, mime_type, data, status, created_at)
    SELECT ?, ?, ?, ?, ?, X'', 'pending', ?
    WHERE (SELECT COUNT(*) FROM community_travel_photos WHERE user_id = ? AND status != 'rejected') < 20`)
    .bind(id, user.id, clean(form.get("caption"), 180), clean(form.get("location"), 120), file.type, createdAt, user.id);
  const chunkStatements = [];
  const chunkSize = 900_000;
  for (let offset = 0, chunkIndex = 0; offset < bytes.length; offset += chunkSize, chunkIndex++) {
    chunkStatements.push(env.DB.prepare(`INSERT INTO community_travel_photo_chunks (photo_id, chunk_index, data)
      SELECT id, ?, ? FROM community_travel_photos WHERE id = ?`)
      .bind(chunkIndex, bytes.subarray(offset, offset + chunkSize), id));
  }
  const [inserted] = await env.DB.batch([insertPhoto, ...chunkStatements]);
  if (!inserted.meta.changes) return json({ error: "You can keep up to 20 submitted or approved photos. Delete one before uploading another." }, 429);
  await broadcastSubmissionUpdate(env);
  return json({ id, status: "pending", message: "Photo submitted for review. Only you can see it until an admin approves it." }, 201);
}

async function adminTravelPhotos(request, env, ctx) {
  if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
  const admin = await currentAdmin(request, env);
  if (admin.response) return admin.response;
  if (request.method === "GET") {
    const result = await env.DB.prepare(`SELECT p.id, p.caption, p.location, p.created_at, u.name AS uploader_name, u.email AS uploader_email
      FROM community_travel_photos p JOIN auth_users u ON u.id = p.user_id
      WHERE p.status = 'pending' ORDER BY p.created_at ASC LIMIT 100`).all();
    return json({ photos: (result.results || []).map(row => ({ ...row, imageUrl: `/api/travel-photos/${encodeURIComponent(row.id)}/image` })) });
  }
  const match = /^\/api\/admin\/travel-photos\/([^/]+)$/.exec(new URL(request.url).pathname);
  if (!match || request.method !== "PATCH") return json({ error: "Unsupported photo review action." }, 405);
  let body;
  try { body = await readRequestJson(request); } catch { return json({ error: "The review action could not be read." }, 400); }
  if (!["approved", "rejected"].includes(body?.status)) return json({ error: "Choose approve or reject." }, 400);
  const id = decodeURIComponent(match[1]);
  const reviewedAt = new Date().toISOString();
  const photo = await env.DB.prepare(`UPDATE community_travel_photos SET status = ?, reviewed_at = ?, reviewed_by = ?
    WHERE id = ? AND status = 'pending' RETURNING user_id`).bind(body.status, reviewedAt, admin.user.email, id).first();
  if (!photo) return json({ error: "This photo is no longer waiting for review." }, 404);
  await finishReviewInBackground(ctx, [broadcastAccountDecision(env, photo.user_id), broadcastSubmissionUpdate(env)]);
  return json({ id, status: body.status, reviewedAt });
}

function publicInquiry(row) {
  return {
    reference: row.reference,
    type: row.type,
    status: row.status,
    paymentStatus: row.payment_status,
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    trip: row.trip,
    tripName: row.trip_name,
    date: row.date,
    guests: row.guests,
    place: row.place,
    style: row.style,
    dates: row.dates,
    people: row.people,
    interest: row.interest,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
    reviewedBy: row.reviewed_by
  };
}

async function sendDecisionEmail(env, inquiry, status) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { sent: false, reason: "email_not_configured" };
  const subject = `Update to your TREKKING ${inquiry.type} request`;
  const requestLabel = inquiry.trip_name || inquiry.place || inquiry.interest || `${inquiry.type} request`;
  const decisionText = status === "accepted" ? "accepted" : "declined";
  const confirmation = inquiry.type === "booking" && status === "accepted"
    ? "This is an update to your request, not final trip confirmation. The team will contact you to confirm availability and itinerary details."
    : "If you have questions, please reply to this email or contact the TREKKING team.";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [inquiry.email],
        subject,
        text: `Hello ${inquiry.name},\n\nThe TREKKING team has ${decisionText} your ${requestLabel}.\nReference: ${inquiry.reference}\n\n${confirmation}\n\nTREKKING`
      }),
      signal: AbortSignal.timeout(12_000)
    });
    if (!response.ok) {
      console.error("Decision email delivery failed", response.status);
      return { sent: false, reason: "email_delivery_failed" };
    }
    return { sent: true, reason: "sent" };
  } catch (error) {
    console.error("Decision email request failed", error.name || "Error");
    return { sent: false, reason: "email_delivery_failed" };
  }
}

function inquiryAccountRequest(row) {
  return accountRequest({
    reference: row.reference,
    type: row.type,
    status: row.status,
    paymentStatus: row.payment_status,
    trip: row.trip_name || row.trip || row.place || row.interest,
    date: row.date || row.dates,
    reviewedAt: row.reviewed_at
  });
}

async function readAccountRequests(env, user) {
  const owner = "(user_id = ? OR (user_id IS NULL AND email = ?))";
  const email = user.email.toLowerCase();
  const columns = "reference, type, status, payment_status, trip_name, trip, place, interest, date, dates, reviewed_at";
  const [requests, reviewed, photos] = await env.DB.batch([
    env.DB.prepare(`SELECT ${columns} FROM inquiries WHERE ${owner}
      ORDER BY created_at DESC LIMIT 20`).bind(user.id, email),
    env.DB.prepare(`SELECT ${columns} FROM inquiries WHERE ${owner} AND status IN ('accepted', 'rejected')
      ORDER BY COALESCE(reviewed_at, created_at) DESC LIMIT 20`).bind(user.id, email),
    env.DB.prepare(`SELECT id, caption, status, reviewed_at FROM community_travel_photos
      WHERE user_id = ? AND status IN ('approved', 'rejected') ORDER BY reviewed_at DESC LIMIT 20`).bind(user.id)
  ]);
  const decisions = [
    ...reviewed.results.map(inquiryAccountRequest),
    ...photos.results.map(photo => accountRequest({
      reference: photo.id, type: "photo", status: photo.status, trip: photo.caption, reviewedAt: photo.reviewed_at
    }))
  ].sort((a, b) => (b.reviewedAt || "").localeCompare(a.reviewedAt || "")).slice(0, 20);
  return { requests: requests.results.map(inquiryAccountRequest), decisions };
}

export async function handleSubmissionRequest(request, env, ctx) {
  const url = new URL(request.url);
  const { pathname } = url;
  if (pathname === "/api/travel-photos") {
    try { return await userTravelPhotos(request, env); }
    catch (error) {
      console.error("D1 community photo request failed", error.name || "Error");
      return json({ error: "Community photos are temporarily unavailable. Please try again." }, 500);
    }
  }
  const travelPhotoImageMatch = /^\/api\/travel-photos\/([^/]+)\/image$/.exec(pathname);
  if (travelPhotoImageMatch) {
    try { return await travelPhotoImage(request, env, decodeURIComponent(travelPhotoImageMatch[1])); }
    catch (error) {
      console.error("D1 community photo image failed", error.name || "Error");
      return new Response("Photo unavailable", { status: 500, headers: { "Cache-Control": "no-store" } });
    }
  }
  if (pathname.startsWith("/api/admin/travel-photos")) {
    try { return await adminTravelPhotos(request, env, ctx); }
    catch (error) {
      console.error("D1 community photo review failed", error.name || "Error");
      return json({ error: "Photo review is temporarily unavailable. Please try again." }, 500);
    }
  }
  const travelPhotoMatch = /^\/api\/travel-photos\/([^/]+)$/.exec(pathname);
  if (travelPhotoMatch && request.method === "DELETE") {
    try { return await userTravelPhotos(request, env); }
    catch (error) {
      console.error("D1 community photo delete failed", error.name || "Error");
      return json({ error: "The photo could not be deleted. Please try again." }, 500);
    }
  }
  if (pathname === "/api/payments/config" && request.method === "GET") {
    return json({ enabled: false, amountInr: null, currency: "INR" });
  }
  if (pathname === "/api/newsletter") {
    try { return await subscribeNewsletter(request, env); }
    catch (error) {
      console.error("D1 newsletter signup failed", error);
      return json({ error: "We couldn't save your signup. Please try again." }, 500);
    }
  }
  const bookingStatusMatch = /^\/api\/bookings\/([^/]+)$/.exec(pathname);
  if (bookingStatusMatch && request.method === "GET") {
    const user = await readCurrentUser(request, env);
    if (!user) return json({ error: "Sign in to view your booking status." }, 401);
    let reference;
    try { reference = decodeURIComponent(bookingStatusMatch[1]); }
    catch { return json({ error: "Invalid booking reference." }, 400); }
    const booking = await env.DB.prepare("SELECT reference, status, payment_status, trip_name, trip, user_id, email FROM inquiries WHERE reference = ? AND type = 'booking'")
      .bind(reference).first();
    const owner = booking && (booking.user_id ? booking.user_id === user.id : booking.email.toLowerCase() === user.email.toLowerCase());
    if (!booking || (!owner && !(featureEnabled("ADMIN_PANEL") && user.isAdmin))) {
      return json({ error: "Booking request not found." }, 404);
    }
    return json({ reference: booking.reference, status: booking.status, paymentStatus: booking.payment_status || "unpaid", trip: booking.trip_name || booking.trip });
  }
  if (["/api/bookings", "/api/inquiries/planner", "/api/inquiries/contact", "/api/inquiries/journey"].includes(pathname)) {
    const type = pathname === "/api/bookings" ? "booking" : pathname.endsWith("planner") ? "planner" : "contact";
    try { return await submitInquiry(request, env, type, pathname === "/api/inquiries/journey"); }
    catch (error) {
      console.error("D1 form submission failed", error);
      return json({ error: "We couldn’t save your request. Please try again." }, 500);
    }
  }
  if (pathname === "/api/account/requests" && request.method === "GET") {
    const user = await readCurrentUser(request, env);
    if (!user) return json({ error: "Sign in to view your trip requests." }, 401);
    try { return json(await readAccountRequests(env, user)); }
    catch (error) {
      console.error("Account request history lookup failed", error.name || "Error");
      return json({ error: "Requests and notifications are temporarily unavailable." }, 503);
    }
  }
  if (pathname === "/api/admin/inquiries" && request.method === "GET") {
    if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
    const admin = await currentAdmin(request, env);
    if (admin.response) return admin.response;
    const [result, subscriberResult] = await Promise.all([
      env.DB.prepare("SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 500").all(),
      env.DB.prepare("SELECT reference, email, created_at FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 500").all()
    ]);
    const inquiries = (result.results || []).map(publicInquiry);
    const subscribers = (subscriberResult.results || []).map(row => ({
      reference: row.reference,
      type: "newsletter",
      status: "subscribed",
      name: "",
      email: row.email,
      createdAt: row.created_at
    }));
    return json({ inquiries: [...inquiries, ...subscribers] });
  }
  const actionMatch = /^\/api\/admin\/inquiries\/([^/]+)$/.exec(pathname);
  if (actionMatch) {
    if (request.method !== "PATCH") return json({ error: "Use PATCH to update a submitted form." }, 405);
    if (!sameOrigin(request)) return json({ error: "This request could not be verified." }, 403);
    const admin = await currentAdmin(request, env);
    if (admin.response) return admin.response;
    let body;
    try { body = await readRequestJson(request); } catch { return json({ error: "The review action could not be read." }, 400); }
    const status = body?.status;
    if (!["accepted", "rejected"].includes(status)) return json({ error: "Choose accept or reject for this submission." }, 400);
    const reference = decodeURIComponent(actionMatch[1]);
    const fields = "reference, type, status, reviewed_at, user_id, name, email, trip_name, place, interest";
    const resend = body.resend === true;
    const updated = resend ? null : await env.DB.prepare(`UPDATE inquiries SET status = ?, reviewed_at = ?, reviewed_by = ?
      WHERE reference = ? AND status <> ? RETURNING ${fields}`)
      .bind(status, new Date().toISOString(), admin.user.email, reference, status).first();
    const inquiry = updated || await env.DB.prepare(`SELECT ${fields} FROM inquiries WHERE reference = ?`).bind(reference).first();
    if (!inquiry) return json({ error: "Submitted form not found." }, 404);
    if (!updated && inquiry.status !== status) return json({ error: "This decision changed. Refresh the submission before trying again." }, 409);
    const emailQueued = Boolean(featureEnabled("DECISION_EMAILS") && (updated || resend) && env.RESEND_API_KEY && env.EMAIL_FROM);
    const tasks = [];
    if (updated) tasks.push(broadcastAccountDecision(env, inquiry.user_id, inquiry.email), broadcastSubmissionUpdate(env));
    if (emailQueued) tasks.push(sendDecisionEmail(env, inquiry, status));
    await finishReviewInBackground(ctx, tasks);
    const notificationMessage = updated ? "Decision saved and available in account notifications." : "Decision already saved.";
    const emailMessage = emailQueued ? " Email delivery queued." : resend ? " Email delivery is unavailable." : "";
    return json({ reference, status, reviewedAt: inquiry.reviewed_at, notificationMessage: notificationMessage + emailMessage });
  }
  return null;
}
