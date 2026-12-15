import { mountMessageDraft } from "./message-drafts.js";

const endpoint = "/api/support-chat";
const fileLimit = 10 * 1024 * 1024;
const previewImageTypes = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const clockFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const formatTime = time => timeFormat.format(new Date(time));

async function request(path, { signal, ...options }) {
  const response = await fetch(`${endpoint}/${path}`, { cache: "no-store", signal, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "The chat request failed. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export function setupSupportNotifications({ features, render, initialUser }) {
  const Audio = features.NOTIFICATION_SOUND === false ? null : window.AudioContext || window.webkitAudioContext;
  const beepInterval = 5_000;
  let user;
  let session;
  let paused = false;
  let adminInbox = false;
  let unread = 0;
  let conversations = new Map();
  let socket;
  let retryAt = 0;
  let retryDelay = 1_000;
  let lastRefresh = 0;
  let loading = false;
  let refreshQueued = false;
  let audio;
  let alarm;
  let releaseSoundLock;
  let requestingSoundLock = false;

  function renderUnread() {
    render({ adminInbox, unread, soundBlocked: Boolean(Audio && audio?.state !== "running") });
  }

  function playBeep() {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const now = audio.currentTime;
    tone.frequency.setValueAtTime(740, now);
    volume.gain.setValueAtTime(0.001, now);
    volume.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.26);
  }

  function canBeep() {
    return unread > 0 && !paused && audio?.state === "running";
  }

  function updateAlarm() {
    if (!canBeep()) {
      clearTimeout(alarm);
      alarm = undefined;
      releaseSoundLock?.();
      releaseSoundLock = undefined;
    } else if (alarm === undefined) {
      // Give the visible conversation time to acknowledge messages before sounding.
      alarm = setTimeout(beep, 1_000);
    }
  }

  function beep() {
    alarm = undefined;
    if (!canBeep()) return;
    alarm = setTimeout(beep, beepInterval);
    if (!navigator.locks || releaseSoundLock) {
      playBeep();
      return;
    }
    if (requestingSoundLock) return;
    const account = session;
    requestingSoundLock = true;
    navigator.locks.request(`trekking-chat-sound:${user.id}`, { ifAvailable: true }, lock => {
      if (!lock || account !== session || !canBeep()) return;
      playBeep();
      // Keep one tab responsible for sound until the unread messages clear.
      return new Promise(resolve => { releaseSoundLock = resolve; });
    }).catch(() => {
      if (account === session && canBeep()) playBeep();
    }).finally(() => { requestingSoundLock = false; });
  }

  function enableSound() {
    if (!user || !Audio || audio?.state === "running") return;
    try {
      if (!audio) {
        audio = new Audio();
        audio.addEventListener("statechange", () => {
          renderUnread();
          updateAlarm();
        });
      }
      audio.resume().catch(() => {});
    } catch { /* Unread notifications remain available if audio is blocked. */ }
  }

  function disconnect() {
    const connection = socket;
    socket = undefined;
    connection?.close();
  }

  function setUser(nextUser) {
    if (user?.id === nextUser?.id && user?.isAdmin === nextUser?.isAdmin) return;
    session?.abort();
    disconnect();
    user = nextUser;
    adminInbox = Boolean(user?.isAdmin && features.ADMIN_PANEL !== false);
    session = user ? new AbortController() : undefined;
    unread = 0;
    conversations.clear();
    loading = refreshQueued = false;
    lastRefresh = retryAt = 0;
    retryDelay = 1_000;
    renderUnread();
    updateAlarm();
    maintainConnection();
  }

  async function refresh() {
    if (!session || paused) return;
    if (loading) {
      refreshQueued = true;
      return;
    }
    const account = session;
    loading = true;
    lastRefresh = Date.now();
    try {
      const result = await request("unread", { signal: account.signal });
      if (account !== session || paused) return;
      adminInbox = result.adminInbox === true;
      unread = result.unread;
      conversations = new Map((result.conversations || []).map(item => [item.member, item.unread]));
      renderUnread();
      updateAlarm();
      window.dispatchEvent(new Event("trekking-support-unread"));
    } catch (error) {
      if (account === session && [401, 403].includes(error.status)) setUser(null);
    } finally {
      if (account === session) {
        loading = false;
        if (refreshQueued) {
          refreshQueued = false;
          refresh();
        }
      }
    }
  }

  function sync() {
    refresh();
    window.dispatchEvent(new Event("trekking-support-sync"));
  }

  function maintainConnection() {
    if (!session || paused) return;
    const now = Date.now();
    if (features.LIVE_UPDATES !== false && window.WebSocket && !socket && now >= retryAt) {
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const connection = new WebSocket(`${protocol}//${location.host}${endpoint}/events`);
      socket = connection;
      connection.addEventListener("open", () => {
        if (socket === connection) retryDelay = 1_000;
      });
      connection.addEventListener("message", () => {
        if (socket === connection) sync();
      });
      connection.addEventListener("close", () => {
        if (socket !== connection) return;
        socket = undefined;
        retryAt = Date.now() + retryDelay;
        retryDelay = Math.min(60_000, retryDelay * 2);
      });
    }
    const connected = socket && socket.readyState === WebSocket.OPEN;
    if (now - lastRefresh >= (connected ? 30_000 : 5_000)) refresh();
  }

  window.addEventListener("trekking-auth-state", event => setUser(event.detail.user));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) sync(); });
  window.addEventListener("focus", sync);
  window.addEventListener("online", () => { retryAt = 0; maintainConnection(); sync(); });
  window.addEventListener("pagehide", () => {
    paused = true;
    disconnect();
    updateAlarm();
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    paused = false;
    retryAt = 0;
    maintainConnection();
    sync();
  });
  if (Audio) {
    document.addEventListener("pointerup", enableSound, { capture: true });
    document.addEventListener("keydown", enableSound, { capture: true });
    document.addEventListener("click", event => {
      if (event.target.closest("[data-support-enable-sound]")) enableSound();
    });
  }
  setInterval(maintainConnection, 5_000);
  setUser(initialUser);
  renderUnread();
  return { refresh, render: renderUnread, unreadFor: member => conversations.get(member) || 0 };
}

function renderMessageAvatar(avatar, fromAdmin, member) {
  const initials = (member?.name || "").trim().split(/\s+/).slice(0, 2)
    .map(part => part.match(/[\p{L}\p{N}]/u)?.[0] || "").join("").toUpperCase();
  avatar.textContent = fromAdmin ? "T" : initials || "M";
  const url = fromAdmin ? "/api/site-assets/favicon.svg" : member?.avatarUrl;
  if (!url) return;
  const image = document.createElement("img");
  image.alt = "";
  image.hidden = true;
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("load", () => { image.hidden = false; }, { once: true });
  image.addEventListener("error", () => image.remove(), { once: true });
  image.src = url;
  avatar.append(image);
}

function renderReceipt(receipt, seen) {
  const label = seen ? "Seen" : "Sent";
  receipt.title = label;
  receipt.classList.toggle("is-seen", Boolean(seen));
  receipt.querySelector("i").className = seen ? "bi bi-check2-all" : "bi bi-check2";
  receipt.querySelector("span").textContent = label;
}

function trimLinkPunctuation(value) {
  const openings = { ")": "(", "]": "[", "}": "{" };
  let link = value.replace(/[.,!?;:'…]+$/, "");
  while (Object.hasOwn(openings, link.at(-1))) {
    const last = link.at(-1);
    if (link.split(last).length <= link.split(openings[last]).length) break;
    link = link.slice(0, -1).replace(/[.,!?;:'…]+$/, "");
  }
  return link;
}

function renderMessageText(element, text) {
  const candidates = text.matchAll(/(?<![\p{L}\p{N}_@/])(?:https?:\/\/|www\.)[^\s<>“”‘’"`\u0000-\u001f]+/giu);
  let offset = 0;
  for (const match of candidates) {
    const label = trimLinkPunctuation(match[0]);
    const address = /^www\./i.test(label) ? `https://${label}` : label;
    let url;
    try { url = new URL(address); } catch { continue; }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
    const link = document.createElement("a");
    link.className = "support-message-link";
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    element.append(text.slice(offset, match.index), link);
    offset = match.index + label.length;
  }
  element.append(text.slice(offset));
}

function messageElement(message, admin, member, enabled) {
  const row = document.createElement("div");
  row.className = "support-message-row";
  row.dataset.messageId = message.id;
  const mine = message.fromAdmin === admin;
  if (mine) row.classList.add("is-mine");
  if (enabled("CHAT_AVATARS")) {
    const avatar = document.createElement("span");
    avatar.className = message.fromAdmin ? "support-message-avatar" : "support-message-avatar support-member-avatar";
    avatar.setAttribute("aria-hidden", "true");
    renderMessageAvatar(avatar, message.fromAdmin, member);
    row.append(avatar);
  }
  const bubble = document.createElement("article");
  bubble.className = "support-message";
  const meta = document.createElement("div");
  meta.className = "support-message-meta";
  const sender = document.createElement("span");
  sender.className = "visually-hidden";
  sender.textContent = message.fromAdmin === admin ? "You, " : admin ? "Member, " : "TREKKING, ";
  const timestamp = document.createElement("time");
  timestamp.dateTime = new Date(message.createdAt).toISOString();
  timestamp.title = formatTime(message.createdAt);
  timestamp.textContent = clockFormat.format(new Date(message.createdAt));
  if (message.editedAt && !message.deletedAt) {
    const edited = document.createElement("span");
    edited.textContent = "Edited";
    meta.append(edited);
  }
  meta.append(sender, timestamp);
  if (message.deletedAt || message.text) {
    const text = document.createElement("p");
    text.className = message.deletedAt ? "support-message-text is-deleted" : "support-message-text";
    if (message.deletedAt) text.textContent = "This message was deleted.";
    else renderMessageText(text, message.text);
    bubble.append(text);
  }
  if (enabled("CHAT_ATTACHMENTS") && !message.deletedAt && message.file) {
    const { name, type, url } = message.file;
    if (type.startsWith("image/")) {
      const photo = document.createElement("img");
      photo.src = url;
      photo.alt = name;
      photo.loading = "lazy";
      bubble.append(photo);
    } else if (type.startsWith("video/")) {
      const video = document.createElement("video");
      video.src = url;
      video.preload = "metadata";
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("aria-label", name);
      bubble.append(video);
    }
    const download = document.createElement("a");
    download.className = "support-download";
    download.href = `${url}?download=1`;
    download.download = name;
    download.textContent = `Download ${name}`;
    bubble.append(download);
  }
  if (enabled("CHAT_READ_RECEIPTS") && mine && !message.deletedAt) {
    const receipt = document.createElement("span");
    receipt.className = "support-message-receipt";
    receipt.innerHTML = '<i aria-hidden="true"></i><span class="visually-hidden"></span>';
    renderReceipt(receipt, message.seenAt);
    meta.append(receipt);
  }
  const edit = enabled("CHAT_EDIT") && message.text;
  const remove = enabled("CHAT_DELETE");
  if (mine && !message.deletedAt && (edit || remove)) {
    const menu = document.createElement("details");
    menu.className = "support-message-menu";
    menu.innerHTML = `<summary aria-label="Message options"><i class="bi bi-three-dots" aria-hidden="true"></i></summary>
      <div class="support-message-menu-buttons">
        ${edit ? '<button type="button" data-message-action="edit">Edit</button>' : ""}
        ${remove ? '<button type="button" data-message-action="delete">Delete</button>' : ""}
      </div>`;
    meta.append(menu);
  }
  bubble.append(meta);
  row.append(bubble);
  return row;
}

export function setupSupportChat(root, { admin, signal, notifications, features = {} }) {
  const enabled = name => features[name] !== false;
  root.innerHTML = `
    <div class="support-layout${admin ? " support-layout-admin" : ""}">
      ${admin ? `<aside class="support-inbox" aria-labelledby="support-inbox-title">
        <h2 class="h5" id="support-inbox-title">Conversations</h2>
        <p class="support-muted" data-support-inbox-status role="status"></p>
        <div class="support-inbox-list" data-support-inbox></div>
        <button type="button" class="btn btn-outline-navy btn-sm mt-2" data-support-more hidden>More conversations</button>
      </aside>` : ""}
      <div class="support-thread">
        ${admin ? `<div class="support-thread-heading">
          <button type="button" class="support-thread-back" aria-label="Back to conversations" data-support-back><i class="bi bi-arrow-left" aria-hidden="true"></i></button>
          <h2 class="h5" data-support-title>Choose a conversation</h2>
        </div>` : ""}
        <p class="support-muted" data-support-status role="status">Connecting…</p>
        <button type="button" class="btn btn-primary-navy" data-open-auth data-support-signin hidden>Sign in to chat</button>
        <div data-support-conversation hidden>
          <div class="support-messages" data-support-log tabindex="0" role="log" aria-label="Chat messages" aria-relevant="additions">
            <button type="button" class="btn btn-outline-navy btn-sm" data-support-older hidden>Load earlier messages</button>
            <div class="support-message-list" data-support-messages></div>
          </div>
          <form class="support-composer" data-support-form>
            <div class="support-composer-actions">
              <div class="support-composer-input">
                <input type="file" class="visually-hidden" id="support-file" name="file" aria-describedby="support-file-hint"${enabled("CHAT_ATTACHMENTS") ? "" : " disabled"}>
                <label class="support-attachment-label" for="support-file"${enabled("CHAT_ATTACHMENTS") ? "" : ' data-feature-off'}><i class="bi bi-paperclip" aria-hidden="true"></i><span class="visually-hidden">Attach file</span></label>
                <small class="visually-hidden" id="support-file-hint">Up to 10 MB</small>
                <label class="visually-hidden" for="support-message">Your message</label>
                <textarea class="form-control support-message-input" id="support-message" name="message" rows="1" maxlength="4000" placeholder="Write a message" aria-describedby="support-message-keys" enterkeyhint="send"></textarea>
                <small class="visually-hidden" id="support-message-keys">Enter sends. Shift+Enter adds a new line.</small>
              </div>
              <button type="submit" class="btn btn-primary-navy support-send" aria-label="Send message"><i class="bi bi-send-fill" aria-hidden="true"></i><span>Send</span></button>
            </div>
            <div class="support-file-selection" data-support-file-selection hidden>
              <img class="support-file-preview" data-support-file-preview alt="" hidden>
              <span data-support-filename></span>
              <button type="button" class="btn btn-outline-navy btn-sm" data-support-remove-file>Remove file</button>
            </div>
          </form>
          <p class="support-muted support-send-status" data-support-send-status role="status"></p>
        </div>
      </div>
      <dialog class="support-message-dialog" data-support-message-dialog aria-labelledby="support-message-action-title">
        <form data-support-message-action-form>
          <h3 class="h5" id="support-message-action-title"></h3>
          <label data-support-edit-field><span class="form-label">Message</span><textarea class="form-control" name="text" rows="4" maxlength="4000"></textarea></label>
          <p data-support-delete-note hidden>This removes the message and any attachment for both people in the chat.</p>
          <p class="support-muted" role="status" data-support-action-status></p>
          <div class="support-message-dialog-actions">
            <button type="button" class="btn btn-outline-navy" data-support-cancel-action>Cancel</button>
            <button type="submit" class="btn btn-primary-navy"></button>
          </div>
        </form>
      </dialog>
    </div>`;

  const get = selector => root.querySelector(selector);
  const layout = get(".support-layout");
  const inbox = get("[data-support-inbox]");
  const inboxStatus = get("[data-support-inbox-status]");
  const more = get("[data-support-more]");
  const status = get("[data-support-status]");
  const signIn = get("[data-support-signin]");
  const conversation = get("[data-support-conversation]");
  const log = get("[data-support-log]");
  const messages = get("[data-support-messages]");
  const older = get("[data-support-older]");
  const form = get("[data-support-form]");
  const composer = get("#support-message");
  const draftKind = admin ? "reply" : "member";
  const composerDraft = mountMessageDraft(composer, draftKind, {
    anchor: form.querySelector(".support-composer-actions"), fill: false
  });
  const send = form.querySelector('[type="submit"]');
  const sendStatus = get("[data-support-send-status]");
  const attachment = get("#support-file");
  const fileSelection = get("[data-support-file-selection]");
  const filePreview = get("[data-support-file-preview]");
  const actionDialog = get("[data-support-message-dialog]");
  const actionForm = get("[data-support-message-action-form]");
  const actionText = actionForm.elements.namedItem("text");
  const editDraft = mountMessageDraft(actionText, draftKind, { anchor: actionText.closest("label"), fill: false });
  const actionStatus = get("[data-support-action-status]");
  const actionSubmit = actionForm.querySelector('[type="submit"]');
  const entries = new Map();
  let thread;
  let selectedFile;
  let filePreviewUrl;
  let composerResizeFrame;
  let composerScrollTimer;
  let composerWidth;
  let activeAction;
  let receiptTimer;
  let inboxLoading = false;
  let nextInbox = 0;
  let loadedOlderInbox = false;
  let interval;
  let signedOut = false;
  let owner;
  let showingInbox = false;

  const observer = new IntersectionObserver(changes => {
    if (!thread) return;
    for (const entry of changes) {
      const id = Number(entry.target.dataset.messageId);
      if (thread.rows.get(id)?.node !== entry.target) continue;
      if (entry.isIntersecting && entry.intersectionRatio > 0) thread.visible.add(id);
      else thread.visible.delete(id);
    }
    queueReceipts();
  });

  function clearMessageView() {
    observer.disconnect();
    clearTimeout(receiptTimer);
    receiptTimer = undefined;
    if (actionDialog.open) actionDialog.close();
    activeAction = null;
    messages.replaceChildren();
  }

  function showError(error, element = status) {
    if (signal.aborted || error.name === "AbortError") return;
    element.textContent = error.message;
    if (error.status === 401 || error.status === 403) {
      if (error.status === 401) signIn.hidden = false;
      status.textContent = error.message;
      conversation.hidden = true;
      clearMessageView();
      inbox?.replaceChildren();
      entries.clear();
      nextInbox = 0;
      loadedOlderInbox = false;
      form.reset();
      setAttachment();
      thread = undefined;
      layout.classList.remove("is-thread-open");
      if (more) more.hidden = true;
      signedOut = true;
    }
  }

  function renderInboxUnread() {
    for (const button of inbox.children) {
      const count = notifications.unreadFor(button.dataset.supportMember);
      const badge = button.querySelector(".support-unread-badge");
      badge.hidden = !count;
      badge.textContent = count ? `${count} unread` : "";
    }
  }

  function renderInbox() {
    const focusedMember = document.activeElement?.dataset.supportMember;
    inbox.replaceChildren(...[...entries.values()].sort((a, b) => b.latest - a.latest).map(item => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "support-conversation-button";
      button.dataset.supportMember = item.id;
      button.setAttribute("aria-pressed", String(thread?.member === item.id));
      const name = document.createElement("strong");
      name.textContent = item.name || item.email;
      const caption = document.createElement("span");
      caption.textContent = item.body || item.file_name;
      const badge = document.createElement("span");
      badge.className = "support-unread-badge";
      button.append(name, caption, badge);
      return button;
    }));
    renderInboxUnread();
    if (focusedMember) [...inbox.children].find(button => button.dataset.supportMember === focusedMember)?.focus({ preventScroll: true });
    inboxStatus.textContent = entries.size ? "" : "No conversations yet.";
  }

  async function loadInbox(before = 0) {
    if (!admin || inboxLoading) return;
    inboxLoading = true;
    more.disabled = true;
    try {
      const result = await request(`inbox?before=${before}`, { signal });
      if (!before && !loadedOlderInbox) entries.clear();
      for (const item of result.conversations) entries.set(item.id, item);
      if (before || !loadedOlderInbox) nextInbox = result.hasMore ? result.conversations.at(-1).latest : 0;
      if (before) loadedOlderInbox = true;
      more.hidden = !nextInbox;
      const latestMember = result.conversations[0];
      if (!thread && !showingInbox && latestMember) selectThread(latestMember.id, latestMember.name || latestMember.email);
      else {
        renderInbox();
        if (!thread) status.textContent = "New member messages appear here.";
      }
    } catch (error) { showError(error, inboxStatus); }
    finally {
      inboxLoading = false;
      more.disabled = false;
    }
  }

  function appendMessages(current, rows, prepend = false) {
    const newRows = rows.filter(message => !current.rows.has(message.id))
      .map(message => current.historyUpdates?.get(message.id) || message);
    if (!newRows.length) return;
    const height = log.scrollHeight;
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 120;
    const nodes = newRows.map(message => registerMessage(current, message));
    if (prepend) {
      messages.prepend(...nodes);
      log.scrollTop += log.scrollHeight - height;
    } else {
      messages.append(...nodes);
      if (atEnd || newRows.some(message => message.fromAdmin === admin)) log.scrollTop = log.scrollHeight;
    }
    current.first = Math.min(current.first || Infinity, newRows[0].id);
    current.last = Math.max(current.last, newRows.at(-1).id);
  }

  function registerMessage(current, message) {
    const node = messageElement(message, admin, current.memberProfile, enabled);
    current.rows.set(message.id, { message, node });
    if (message.fromAdmin !== admin && !message.seenAt && !message.deletedAt) observer.observe(node);
    return node;
  }

  function applyMessageUpdates(current, updates) {
    const latest = new Map(updates.map(message => [message.id, message]));
    for (const message of latest.values()) {
      const previous = current.rows.get(message.id);
      if (!previous) {
        current.historyUpdates?.set(message.id, message);
        continue;
      }
      if (previous.message.editedAt !== message.editedAt || previous.message.deletedAt !== message.deletedAt) {
        const focusWasInMessage = previous.node.contains(document.activeElement);
        observer.unobserve(previous.node);
        current.visible.delete(message.id);
        const node = registerMessage(current, message);
        previous.node.replaceWith(node);
        if (focusWasInMessage && !actionDialog.open) (node.querySelector("summary") || log).focus({ preventScroll: true });
        continue;
      }
      if (message.seenAt && !previous.message.seenAt) {
        observer.unobserve(previous.node);
        current.visible.delete(message.id);
        const receipt = previous.node.querySelector(".support-message-receipt");
        if (receipt) renderReceipt(receipt, true);
      }
      previous.message = message;
    }
  }

  function updateMemberProfile(current, memberProfile) {
    if (current.memberProfile?.name === memberProfile?.name && current.memberProfile?.avatarUrl === memberProfile?.avatarUrl) return;
    current.memberProfile = memberProfile;
    for (const avatar of messages.querySelectorAll(".support-member-avatar")) {
      renderMessageAvatar(avatar, false, memberProfile);
    }
  }

  function threadPath(current, params = {}, path = "messages") {
    const query = new URLSearchParams(params);
    if (current.member) query.set("member", current.member);
    return `${path}?${query}`;
  }

  function queueReceipts() {
    if (!thread?.visible.size || thread.sendingReceipts || receiptTimer !== undefined || document.hidden || !document.hasFocus() || conversation.hidden) return;
    receiptTimer = setTimeout(sendReceipts, 250);
  }

  async function sendReceipts() {
    receiptTimer = undefined;
    const current = thread;
    if (!current || document.hidden || !document.hasFocus() || conversation.hidden) return;
    const ids = [...current.visible].slice(0, 50);
    if (!ids.length) return;
    current.sendingReceipts = true;
    let sent = false;
    try {
      await request(threadPath(current, {}, "seen"), {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }), signal
      });
      notifications.refresh();
      if (thread !== current || signal.aborted) return;
      for (const id of ids) {
        const node = current.rows.get(id)?.node;
        if (node) observer.unobserve(node);
        current.visible.delete(id);
      }
      sent = true;
    } catch (error) {
      if (thread === current && [401, 403].includes(error.status)) showError(error);
    } finally {
      current.sendingReceipts = false;
      if (sent && thread === current && !signal.aborted) queueReceipts();
    }
  }

  async function syncMessages() {
    const current = thread;
    if (!current) return;
    if (current.loading) {
      current.reload = true;
      return;
    }
    current.loading = true;
    try {
      let moreNew;
      do {
        const firstLoad = !current.ready;
        const params = firstLoad ? {} : { after: current.last, changesAfter: current.changeCursor };
        const result = await request(threadPath(current, params), { signal });
        if (thread !== current || signal.aborted) return;
        if (!admin && result.adminInbox) {
          location.replace("/admin?section=chat");
          return;
        }
        signIn.hidden = true;
        conversation.hidden = false;
        updateMemberProfile(current, result.memberProfile);
        appendMessages(current, result.messages);
        applyMessageUpdates(current, result.updates || []);
        current.changeCursor = result.changeCursor ?? current.changeCursor;
        if (firstLoad) {
          older.hidden = !result.hasMore;
          composerDraft.fill();
          resizeComposer();
        }
        current.ready = true;
        status.textContent = current.last ? "" : "Send a message to start the conversation.";
        queueReceipts();
        moreNew = !firstLoad && (result.hasMore || result.hasMoreChanges);
      } while (moreNew);
    } catch (error) { if (thread === current) showError(error); }
    finally {
      current.loading = false;
      if (current.reload && thread === current && !signal.aborted) {
        current.reload = false;
        syncMessages();
      }
    }
  }

  function selectThread(member, label) {
    showingInbox = false;
    layout.classList.add("is-thread-open");
    clearMessageView();
    thread = { member, rows: new Map(), visible: new Set(), first: 0, last: 0, changeCursor: 0, ready: false };
    log.scrollTop = 0;
    older.hidden = true;
    form.reset();
    form.inert = false;
    send.disabled = false;
    setAttachment();
    sendStatus.textContent = "";
    conversation.hidden = true;
    status.textContent = "Loading conversation…";
    if (admin) {
      get("[data-support-title]").textContent = `Chat with ${label}`;
      renderInbox();
    }
    syncMessages();
  }

  function setAttachment(file) {
    if (file && (!file.size || file.size > fileLimit)) {
      sendStatus.textContent = file.size ? "Files must be 10 MB or smaller." : "The attached file is empty.";
      return false;
    }
    selectedFile = file;
    if (thread) thread.sendKey = null;
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    filePreviewUrl = file && previewImageTypes.has(file.type) ? URL.createObjectURL(file) : undefined;
    if (filePreviewUrl) filePreview.src = filePreviewUrl;
    else filePreview.removeAttribute("src");
    filePreview.hidden = !filePreviewUrl;
    get("[data-support-filename]").textContent = file?.name || "";
    fileSelection.hidden = !file;
    sendStatus.textContent = "";
    return true;
  }

  function resizeComposer() {
    if (!composer.clientWidth) return;
    const inputScroll = composer.scrollTop;
    const logHeight = log.clientHeight;
    const atBottom = log.scrollHeight - logHeight - log.scrollTop < 24;
    composer.style.height = "0px";
    composer.style.height = `${composer.scrollHeight}px`;
    composer.scrollTop = inputScroll;
    if (atBottom && log.clientHeight !== logHeight) log.scrollTop = log.scrollHeight;
  }

  function scheduleComposerResize() {
    cancelAnimationFrame(composerResizeFrame);
    composerResizeFrame = requestAnimationFrame(resizeComposer);
  }

  const composerSize = new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (width === composerWidth) return;
    composerWidth = width;
    scheduleComposerResize();
  });
  composerSize.observe(composer.parentElement);
  form.addEventListener("reset", scheduleComposerResize);
  composer.addEventListener("scroll", () => {
    if (composer.scrollHeight <= composer.clientHeight) return;
    composer.classList.add("is-scrolling");
    clearTimeout(composerScrollTimer);
    composerScrollTimer = setTimeout(() => composer.classList.remove("is-scrolling"), 750);
  });

  attachment.addEventListener("change", () => setAttachment(attachment.files[0]));
  filePreview.addEventListener("error", () => { filePreview.hidden = true; });
  composer.addEventListener("paste", event => {
    if (!thread || form.inert || !event.clipboardData) return;
    const { files, items } = event.clipboardData;
    const pasted = files.length ? Array.from(files) :
      Array.from(items || []).filter(item => item.kind === "file").map(item => item.getAsFile()).filter(Boolean);
    if (!pasted.length) return;
    event.preventDefault();
    if (!enabled("CHAT_ATTACHMENTS")) {
      sendStatus.textContent = "Chat attachments are currently turned off.";
      return;
    }
    if (!setAttachment(pasted[0])) return;
    attachment.value = "";
    if (pasted.length > 1) sendStatus.textContent = "The first file was attached. You can send one file per message.";
  });
  get("[data-support-remove-file]").addEventListener("click", () => {
    attachment.value = "";
    setAttachment();
    composer.focus({ preventScroll: true });
  });
  composer.addEventListener("input", () => {
    if (thread) thread.sendKey = null;
    scheduleComposerResize();
  });
  composer.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey
        || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    if (!event.repeat && thread && !form.inert && !send.disabled) form.requestSubmit(send);
  });
  older.addEventListener("click", async () => {
    const current = thread;
    if (!current?.first) return;
    older.disabled = true;
    current.historyUpdates = new Map();
    try {
      const result = await request(threadPath(current, { before: current.first }), { signal });
      if (thread !== current) return;
      appendMessages(current, result.messages, true);
      older.hidden = !result.hasMore;
    } catch (error) { if (thread === current) showError(error); }
    finally {
      current.historyUpdates = undefined;
      older.disabled = false;
    }
  });

  messages.addEventListener("click", event => {
    const button = event.target.closest("[data-message-action]");
    if (!button || !thread) return;
    const id = Number(button.closest("[data-message-id]").dataset.messageId);
    const message = thread.rows.get(id)?.message;
    if (!message || message.deletedAt || message.fromAdmin !== admin) return;
    const deleting = button.dataset.messageAction === "delete";
    button.closest("details").open = false;
    activeAction = { current: thread, id, deleting };
    get("#support-message-action-title").textContent = deleting ? "Delete message?" : "Edit message";
    get("[data-support-delete-note]").hidden = !deleting;
    get("[data-support-edit-field]").hidden = deleting;
    actionText.disabled = deleting;
    actionText.required = !deleting;
    actionText.value = deleting ? "" : message.text;
    editDraft.tools.hidden = deleting;
    editDraft.updateLabel();
    actionStatus.textContent = "";
    actionSubmit.textContent = deleting ? "Delete for everyone" : "Save edit";
    actionSubmit.disabled = false;
    actionDialog.showModal();
    (deleting ? get("[data-support-cancel-action]") : actionText).focus();
  });
  get("[data-support-cancel-action]").addEventListener("click", () => actionDialog.close());
  actionDialog.addEventListener("close", () => {
    if (actionDialog.open || !activeAction) return;
    const { current, id } = activeAction;
    activeAction = null;
    if (thread === current) (current.rows.get(id)?.node.querySelector("summary") || log).focus({ preventScroll: true });
  });
  actionForm.addEventListener("submit", async event => {
    event.preventDefault();
    const action = activeAction;
    if (!action || actionSubmit.disabled) return;
    actionSubmit.disabled = true;
    actionStatus.textContent = "";
    const { current, id, deleting } = action;
    const options = deleting ? { method: "DELETE" } : {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: actionText.value })
    };
    try {
      await request(threadPath(current, {}, `messages/${id}`), { ...options, signal });
      if (activeAction === action && actionDialog.open) actionDialog.close();
      if (thread === current) syncMessages();
    } catch (error) {
      if (thread === current && [401, 403].includes(error.status)) showError(error);
      else if (activeAction === action) actionStatus.textContent = error.message;
    } finally {
      if (activeAction === action) actionSubmit.disabled = false;
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const current = thread;
    if (!current || send.disabled) return;
    const body = new FormData(form);
    const file = selectedFile;
    if (!String(body.get("message")).trim() && !file?.size) {
      sendStatus.textContent = "Write a message or choose a file.";
      return;
    }
    current.sendKey ||= crypto.randomUUID();
    body.set("key", current.sendKey);
    if (file) body.set("file", file);
    else body.delete("file");
    send.disabled = true;
    form.inert = true;
    sendStatus.textContent = file ? "Uploading file…" : "Sending…";
    try {
      await request(threadPath(current), { method: "POST", body, signal });
      if (thread !== current) return;
      form.reset();
      current.sendKey = null;
      setAttachment();
      sendStatus.textContent = "";
      await syncMessages();
    } catch (error) { if (thread === current) showError(error, sendStatus); }
    finally {
      if (thread === current) {
        send.disabled = false;
        form.inert = false;
      }
    }
  });

  function sync() {
    if (signal.aborted || signedOut) return;
    loadInbox();
    syncMessages();
  }

  inbox?.addEventListener("click", event => {
    const item = entries.get(event.target.closest("button[data-support-member]")?.dataset.supportMember);
    if (item && thread?.member !== item.id) selectThread(item.id, item.name || item.email);
  });
  get("[data-support-back]")?.addEventListener("click", () => {
    const selected = thread?.member;
    showingInbox = true;
    thread = undefined;
    clearMessageView();
    layout.classList.remove("is-thread-open");
    conversation.hidden = true;
    status.textContent = "Choose a conversation.";
    get("[data-support-title]").textContent = "Choose a conversation";
    renderInbox();
    [...inbox.children].find(button => button.dataset.supportMember === selected)?.focus();
  });
  more?.addEventListener("click", () => loadInbox(nextInbox));
  window.addEventListener("trekking-auth-state", event => {
    const member = event.detail.user?.id || null;
    if (!member) {
      owner = null;
      showError(Object.assign(new Error("Sign in to use live chat."), { status: 401 }));
      return;
    }
    if (!signedOut && (owner === undefined || owner === member)) {
      owner = member;
      return;
    }
    owner = member;
    signedOut = false;
    signIn.hidden = true;
    if (admin) loadInbox();
    else selectThread();
  }, { signal });
  if (admin) window.addEventListener("trekking-support-unread", renderInboxUnread, { signal });
  window.addEventListener("trekking-support-sync", () => {
    if (!document.hidden && document.hasFocus()) {
      sync();
      queueReceipts();
    }
  }, { signal });
  signal.addEventListener("abort", () => {
    clearMessageView();
    clearInterval(interval);
    composerSize.disconnect();
    cancelAnimationFrame(composerResizeFrame);
    clearTimeout(composerScrollTimer);
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
  }, { once: true });
  if (!admin && window.visualViewport) {
    const page = root.closest(".support-page");
    const viewport = window.visualViewport;
    const sizeChat = () => {
      page.style.setProperty("--support-height", `${viewport.height}px`);
      page.style.setProperty("--support-top", `${viewport.offsetTop}px`);
    };
    viewport.addEventListener("resize", sizeChat, { signal });
    viewport.addEventListener("scroll", sizeChat, { signal });
    sizeChat();
  }
  interval = setInterval(() => { if (!document.hidden) sync(); }, 12_000);
  if (admin) loadInbox();
  else selectThread();
}
