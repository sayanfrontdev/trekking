const endpoint = "/api/support-chat";
const fileLimit = 10 * 1024 * 1024;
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

<<<<<<< HEAD
function renderMessageAvatar(avatar, fromAdmin, member) {
  const initials = (member?.name || "").trim().split(/\s+/).slice(0, 2)
    .map(part => part.match(/[\p{L}\p{N}]/u)?.[0] || "").join("").toUpperCase();
  avatar.textContent = fromAdmin ? "T" : initials || "M";
  const url = fromAdmin ? "/images/favicon.svg" : member?.avatarUrl;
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

function messageElement(message, admin, member) {
  const row = document.createElement("div");
  row.className = "support-message-row";
  if (message.fromAdmin === admin) row.classList.add("is-mine");
  const avatar = document.createElement("span");
  avatar.className = message.fromAdmin ? "support-message-avatar" : "support-message-avatar support-member-avatar";
  avatar.setAttribute("aria-hidden", "true");
  renderMessageAvatar(avatar, message.fromAdmin, member);
  const bubble = document.createElement("article");
  bubble.className = "support-message";
=======
function messageElement(message, admin) {
  const bubble = document.createElement("article");
  bubble.className = "support-message";
  if (message.fromAdmin === admin) bubble.classList.add("is-mine");
>>>>>>> b7ea6968498f1a6cd69ace4838d08a5821c065a7
  const meta = document.createElement("div");
  meta.className = "support-message-meta";
  const sender = document.createElement("span");
  sender.className = "visually-hidden";
  sender.textContent = message.fromAdmin === admin ? "You, " : admin ? "Member, " : "TREKKING, ";
  const timestamp = document.createElement("time");
  timestamp.dateTime = new Date(message.createdAt).toISOString();
  timestamp.title = formatTime(message.createdAt);
  timestamp.textContent = clockFormat.format(new Date(message.createdAt));
  meta.append(sender, timestamp);
  if (message.text) {
    const text = document.createElement("p");
    text.className = "support-message-text";
    text.textContent = message.text;
    bubble.append(text);
  }
  if (message.file) {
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
  bubble.append(meta);
<<<<<<< HEAD
  row.append(avatar, bubble);
  return row;
=======
  return bubble;
>>>>>>> b7ea6968498f1a6cd69ace4838d08a5821c065a7
}

export function setupSupportChat(root, { admin, signal }) {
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
                <input type="file" class="visually-hidden" id="support-file" name="file" aria-describedby="support-file-hint">
                <label class="support-attachment-label" for="support-file"><i class="bi bi-paperclip" aria-hidden="true"></i><span class="visually-hidden">Attach file</span></label>
                <small class="visually-hidden" id="support-file-hint">Up to 10 MB</small>
                <label class="visually-hidden" for="support-message">Your message</label>
                <textarea class="form-control support-message-input" id="support-message" name="message" rows="1" maxlength="4000" placeholder="Write a message"></textarea>
              </div>
              <button type="submit" class="btn btn-primary-navy support-send" aria-label="Send message"><i class="bi bi-send-fill" aria-hidden="true"></i><span>Send</span></button>
            </div>
            <div class="support-file-selection" data-support-file-selection hidden>
              <span data-support-filename></span>
              <button type="button" class="btn btn-outline-navy btn-sm" data-support-remove-file>Remove file</button>
            </div>
          </form>
          <p class="support-muted support-send-status" data-support-send-status role="status"></p>
        </div>
      </div>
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
  const send = form.querySelector('[type="submit"]');
  const sendStatus = get("[data-support-send-status]");
  const attachment = get("#support-file");
  const fileSelection = get("[data-support-file-selection]");
  const entries = new Map();
  let thread;
  let inboxLoading = false;
  let nextInbox = 0;
  let loadedOlderInbox = false;
  let socket;
  let retry;
  let interval;
  let signedOut = false;
  let owner;
  let showingInbox = false;

  function showError(error, element = status) {
    if (signal.aborted || error.name === "AbortError") return;
    element.textContent = error.message;
    if (error.status === 401 || error.status === 403) {
      if (error.status === 401) signIn.hidden = false;
      status.textContent = error.message;
      conversation.hidden = true;
      messages.replaceChildren();
      inbox?.replaceChildren();
      entries.clear();
      nextInbox = 0;
      loadedOlderInbox = false;
      form.reset();
      updateFile();
      thread = undefined;
      layout.classList.remove("is-thread-open");
      if (more) more.hidden = true;
      signedOut = true;
      socket?.close();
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
      button.append(name, caption);
      return button;
    }));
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
    const newRows = rows.filter(message => !current.seen.has(message.id));
    if (!newRows.length) return;
    for (const message of newRows) current.seen.add(message.id);
    const height = log.scrollHeight;
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 120;
<<<<<<< HEAD
    const nodes = newRows.map(message => messageElement(message, admin, current.memberProfile));
=======
    const nodes = newRows.map(message => messageElement(message, admin));
>>>>>>> b7ea6968498f1a6cd69ace4838d08a5821c065a7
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

<<<<<<< HEAD
  function updateMemberProfile(current, memberProfile) {
    if (current.memberProfile?.name === memberProfile?.name && current.memberProfile?.avatarUrl === memberProfile?.avatarUrl) return;
    current.memberProfile = memberProfile;
    for (const avatar of messages.querySelectorAll(".support-member-avatar")) {
      renderMessageAvatar(avatar, false, memberProfile);
    }
  }

=======
>>>>>>> b7ea6968498f1a6cd69ace4838d08a5821c065a7
  function threadPath(current, params = {}) {
    const query = new URLSearchParams(params);
    if (current.member) query.set("member", current.member);
    return `messages?${query}`;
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
        const result = await request(threadPath(current, firstLoad ? {} : { after: current.last }), { signal });
        if (thread !== current || signal.aborted) return;
        if (!admin && result.adminInbox) {
          location.replace("/admin?section=chat");
          return;
        }
        signIn.hidden = true;
        conversation.hidden = false;
<<<<<<< HEAD
        updateMemberProfile(current, result.memberProfile);
=======
>>>>>>> b7ea6968498f1a6cd69ace4838d08a5821c065a7
        appendMessages(current, result.messages);
        if (firstLoad) older.hidden = !result.hasMore;
        current.ready ||= result.messages.length > 0;
        status.textContent = current.last ? "" : "Send a message to start the conversation.";
        moreNew = !firstLoad && result.hasMore;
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
    thread = { member, seen: new Set(), first: 0, last: 0, ready: false };
    messages.replaceChildren();
    log.scrollTop = 0;
    older.hidden = true;
    form.reset();
    form.inert = false;
    send.disabled = false;
    updateFile();
    sendStatus.textContent = "";
    conversation.hidden = true;
    status.textContent = "Loading conversation…";
    if (admin) {
      get("[data-support-title]").textContent = `Chat with ${label}`;
      renderInbox();
    }
    syncMessages();
  }

  function updateFile() {
    const file = attachment.files[0];
    get("[data-support-filename]").textContent = file?.name || "";
    fileSelection.hidden = !file;
  }

  attachment.addEventListener("change", updateFile);
  get("[data-support-remove-file]").addEventListener("click", () => {
    attachment.value = "";
    updateFile();
    attachment.focus();
  });
  form.addEventListener("input", () => { if (thread) thread.sendKey = null; });
  older.addEventListener("click", async () => {
    const current = thread;
    if (!current?.first) return;
    older.disabled = true;
    try {
      const result = await request(threadPath(current, { before: current.first }), { signal });
      if (thread !== current) return;
      appendMessages(current, result.messages, true);
      older.hidden = !result.hasMore;
    } catch (error) { if (thread === current) showError(error); }
    finally { older.disabled = false; }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const current = thread;
    if (!current || send.disabled) return;
    const body = new FormData(form);
    const file = attachment.files[0];
    if (file?.size > fileLimit) { sendStatus.textContent = "Files must be 10 MB or smaller."; return; }
    if (!String(body.get("message")).trim() && !file?.size) {
      sendStatus.textContent = "Write a message or choose a file.";
      return;
    }
    current.sendKey ||= crypto.randomUUID();
    body.set("key", current.sendKey);
    send.disabled = true;
    form.inert = true;
    sendStatus.textContent = file ? "Uploading file…" : "Sending…";
    try {
      await request(threadPath(current), { method: "POST", body, signal });
      if (thread !== current) return;
      form.reset();
      current.sendKey = null;
      updateFile();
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

  function connect() {
    if (signal.aborted || signedOut || document.hidden) return;
    const connection = new WebSocket(`${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}${endpoint}/events`);
    socket = connection;
    connection.addEventListener("message", () => { if (socket === connection) sync(); });
    connection.addEventListener("close", () => {
      if (socket === connection && !signal.aborted && !signedOut) retry = setTimeout(connect, 5000);
    });
  }

  inbox?.addEventListener("click", event => {
    const item = entries.get(event.target.closest("button[data-support-member]")?.dataset.supportMember);
    if (item && thread?.member !== item.id) selectThread(item.id, item.name || item.email);
  });
  get("[data-support-back]")?.addEventListener("click", () => {
    const selected = thread?.member;
    showingInbox = true;
    thread = undefined;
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
    socket?.close();
    if (admin) loadInbox();
    else selectThread();
    connect();
  }, { signal });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      sync();
      if (!socket || socket.readyState === WebSocket.CLOSED) { clearTimeout(retry); connect(); }
    }
  }, { signal });
  signal.addEventListener("abort", () => {
    clearInterval(interval);
    clearTimeout(retry);
    socket?.close();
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
  connect();
}
