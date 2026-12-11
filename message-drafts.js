const starterDrafts = {
  contact: [
    "Hello! Could you help me choose a Himalayan trip that balances walking and time to explore locally?",
    "I'd like to learn more about your small-group trips. What should I consider when comparing the routes?",
    "Could you tell me which journeys suit someone looking for a quieter pace and mountain views?"
  ],
  journey: [
    "Could you share the itinerary, daily walking distances, and what's included in this journey?",
    "I'd love to know the best time to do this trip and the level of walking experience you recommend.",
    "Could you explain the accommodation and transport arrangements for this journey?"
  ],
  planner: [
    "I'd like a relaxed itinerary with scenic walks, local food, and enough time to explore each stop.",
    "I'm interested in mountain views and village stays, with a flexible pace and time to rest.",
    "Could you suggest a trip with short walks, local experiences, and a few flexible days?"
  ],
  booking: [
    "Please let me know what is included and what I should prepare before confirming the trip.",
    "Could you share the meeting point, arrival guidance, and recommended gear for this journey?",
    "I'd appreciate more details about the daily pace and accommodation before I confirm."
  ],
  gallery: [
    "Beautiful mountain views! Which route leads to this spot?",
    "The landscape is lovely. When is the best time to see these views?",
    "What a peaceful setting. Is this stop part of one of the walking routes?"
  ],
  question: [
    "Which Himalayan trips are suitable for a first-time trekker?",
    "What should I pack for a short mountain walk?",
    "How do Sandakphu and Darjeeling compare for a relaxed trip?"
  ],
  member: [
    "Hi! Could you help me compare a couple of routes for an upcoming trip?",
    "Hello, I'd like to ask about the walking difficulty and what's included in your journeys.",
    "Hi, could you guide me through the next steps for planning a Himalayan trip?"
  ],
  reply: [
    "Thanks for getting in touch. Which destination and travel dates are you considering?",
    "Hello! Could you share the kind of walking pace you're comfortable with so we can suggest a suitable route?",
    "Thanks for your message. Could you tell us a little about your group and what you'd like to see?"
  ],
  promotion: [
    "Planning a Himalayan getaway? Explore our journeys and contact the trip team to discuss the right route for you.",
    "Find your next mountain escape. Browse our trips and ask the team about routes, pace, and travel options.",
    "From quiet village trails to sweeping ridge views, explore the Himalayan journeys that suit your travel style."
  ]
};

const cacheKey = "trekking-message-drafts";
const mounted = new WeakMap();
let generatedDrafts;
let draftRequest;
let suggestionId = 0;

function getGeneratedDrafts() {
  if (draftRequest) return draftRequest;
  draftRequest = (async () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(cacheKey));
      if (saved?.expires > Date.now()) return generatedDrafts = saved.drafts;
    } catch { /* Use the network when storage is unavailable. */ }
    try {
      const response = await fetch("/api/message-drafts", { method: "POST", signal: AbortSignal.timeout(10_000) });
      if (!response.ok) return;
      const { drafts } = await response.json();
      if (!drafts || !Object.keys(drafts).length) return;
      generatedDrafts = drafts;
      try { sessionStorage.setItem(cacheKey, JSON.stringify({ drafts, expires: Date.now() + 60 * 60_000 })); }
      catch { /* The generated drafts remain available for this page. */ }
      return drafts;
    } catch { /* Starter drafts are available without the network. */ }
  })();
  return draftRequest;
}

function candidateDrafts(kind, limit) {
  const ai = generatedDrafts?.[kind];
  const drafts = Array.isArray(ai) ? ai.filter(text => typeof text === "string" && text.length <= limit) : [];
  return drafts.map(text => ({ text, ai: true })).concat(
    starterDrafts[kind].filter(text => text.length <= limit).map(text => ({ text, ai: false }))
  );
}

export function mountMessageDraft(field, kind, { anchor = field, fill = true } = {}) {
  if (mounted.has(field)) return mounted.get(field);
  if (!field || !Object.hasOwn(starterDrafts, kind)) return;
  const tools = document.createElement("div");
  tools.className = "message-draft-tools";
  tools.innerHTML = `<span class="message-draft-label" role="status"></span>
    <button type="button" data-refresh-draft><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Refresh draft</button>
    <button type="button" data-clear-draft hidden>Clear draft</button>`;
  anchor.after(tools);
  const label = tools.querySelector("span");
  label.id = `message-draft-status-${++suggestionId}`;
  field.setAttribute("aria-describedby", [field.getAttribute("aria-describedby"), label.id].filter(Boolean).join(" "));
  const clear = tools.querySelector("[data-clear-draft]");
  const savedMode = field.dataset.messageDraft;
  let currentDraft = field.value && ["ai", "starter"].includes(savedMode)
    ? { text: field.value, ai: savedMode === "ai" } : undefined;
  let revision = 0;

  function updateLabel() {
    const suggested = currentDraft && field.value === currentDraft.text;
    label.textContent = suggested ? (currentDraft.ai ? "AI draft" : "Suggested draft") : "";
    clear.hidden = !suggested;
    if (suggested) field.dataset.messageDraft = currentDraft.ai ? "ai" : "starter";
  }

  function setValue(draft) {
    currentDraft = draft;
    field.value = draft?.text || "";
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function suggest(replace = false) {
    if (field.disabled || field.readOnly || (!replace && field.value)) return;
    const limit = field.maxLength < 0 ? Infinity : field.maxLength;
    const choices = candidateDrafts(kind, limit).filter(draft => draft.text !== field.value);
    const aiChoices = choices.filter(draft => draft.ai);
    const pool = aiChoices.length ? aiChoices : choices;
    const selected = pool[Math.floor(Math.random() * pool.length)];
    if (!selected) return;
    setValue(selected);
    if (generatedDrafts) return;
    const snapshot = revision;
    getGeneratedDrafts().then(drafts => {
      if (!drafts || revision !== snapshot || field.value !== selected.text || !field.isConnected || field.disabled || field.readOnly
          || (document.activeElement === field && field.selectionStart !== field.selectionEnd)) return;
      const candidates = candidateDrafts(kind, limit).filter(draft => draft.ai && draft.text !== selected.text);
      if (candidates.length) setValue(candidates[Math.floor(Math.random() * candidates.length)]);
    });
  }

  field.addEventListener("input", () => {
    revision++;
    if (field.value !== currentDraft?.text) field.dataset.messageDraft = "edited";
    updateLabel();
  });
  field.form?.addEventListener("reset", () => {
    revision++;
    currentDraft = undefined;
    delete field.dataset.messageDraft;
    updateLabel();
  });
  field.form?.addEventListener("submit", () => { revision++; });
  tools.querySelector("[data-refresh-draft]").addEventListener("click", () => {
    if (field.value && field.value !== currentDraft?.text && !window.confirm("Replace your message with a new suggestion?")) return;
    suggest(true);
  });
  clear.addEventListener("click", () => {
    setValue();
    field.focus({ preventScroll: true });
  });
  const controller = { fill: suggest, tools, updateLabel };
  mounted.set(field, controller);
  updateLabel();
  if (fill && savedMode !== "edited") suggest();
  return controller;
}

export function mountPageMessageDrafts(root) {
  for (const [id, kind] of [
    ["contactMessage", "contact"], ["journeyEnquiryMessage", "journey"],
    ["plannerDream", "planner"], ["bookingNotes", "booking"]
  ]) mountMessageDraft(root.querySelector(`textarea#${id}`), kind);
}
