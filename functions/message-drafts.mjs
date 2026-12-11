const draftTopics = {
  contact: "A visitor asking the TREKKING team for general travel advice.",
  journey: "A visitor asking about a specific Himalayan journey or destination, without naming it.",
  planner: "A visitor describing preferences for a flexible Himalayan trip.",
  booking: "A visitor adding a question or preference to a booking enquiry.",
  gallery: "A short, friendly public comment asking about the photographed place or route. Never claim the visitor has been there.",
  question: "A short question to a trip guide about Himalayan travel.",
  member: "A visitor asking the TREKKING support team for help planning a trip.",
  reply: "A neutral support reply that thanks a visitor and asks a clarifying question without making commitments.",
  promotion: "A short public travel announcement inviting visitors to explore our Himalayan trips. Do not invent an offer, price, or discount."
};

const refreshInterval = 60 * 60_000;
let cachedDrafts = {};
let refreshAt = 0;
let inFlight;

async function generateDrafts(env) {
  const model = encodeURIComponent(env.GEMINI_MODEL || "gemini-3.5-flash-lite");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": env.GEMINI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: "Write editable, natural sample messages for a Himalayan travel website. Return only a JSON object mapping each supplied key to an array of three distinct plain-text messages. Each message must be between 15 and 190 characters. Avoid placeholders, Markdown, personal details, invented prices, claims of availability, promises, and made-up traveller experiences." }] },
      contents: [{ role: "user", parts: [{ text: JSON.stringify(draftTopics) }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.9, maxOutputTokens: 2_000 }
    }),
    signal: AbortSignal.timeout(8_000)
  });
  if (!response.ok) throw new Error("Draft provider unavailable");
  const result = await response.json();
  const parts = result.candidates?.[0]?.content?.parts || [];
  const raw = JSON.parse(parts.filter(part => !part.thought).map(part => part.text || "").join(""));
  const drafts = {};
  for (const kind of Object.keys(draftTopics)) {
    if (!Array.isArray(raw?.[kind])) continue;
    const messages = raw[kind].filter(value => typeof value === "string")
      .map(value => value.replace(/\s+/g, " ").trim())
      .filter(value => value.length >= 15 && value.length <= 190);
    const distinct = [...new Set(messages)].slice(0, 3);
    if (distinct.length) drafts[kind] = distinct;
  }
  return drafts;
}

export async function messageDraftResponse(method, verifiedOrigin, env) {
  const headers = { "Cache-Control": "no-store" };
  if (method !== "POST") return Response.json({ error: "Use POST for message drafts." }, { status: 405, headers });
  if (!verifiedOrigin) return Response.json({ error: "This request could not be verified." }, { status: 403, headers });
  if (!env.GEMINI_API_KEY) return Response.json({ drafts: {} }, { headers });

  if (!inFlight && Date.now() >= refreshAt) {
    inFlight = generateDrafts(env).then(drafts => {
      if (Object.keys(drafts).length) cachedDrafts = drafts;
      refreshAt = Date.now() + refreshInterval;
    }).catch(() => {
      refreshAt = Date.now() + 60_000;
    }).finally(() => { inFlight = undefined; });
  }
  await inFlight;
  return Response.json({ drafts: cachedDrafts }, { headers });
}
