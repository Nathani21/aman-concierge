import "@fontsource/marcellus/latin.css";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "./style.css";
import { parseConciergeUIEvent, type ConciergeUIEvent } from "./contracts/events";
import { findHotel } from "./data/hotels";
import { escapeHtml } from "./lib/html";
import { applyEvent, initialPageState, scrollTarget, type InquiryDraft } from "./lib/page-state";
import { ConciergeClient, type ConciergeConnectionState } from "./livekit/client";
import { pageHtml, scrollToId, updatePage } from "./ui/page";

/** What a visitor might say, with the event the concierge would send in reply. */
const EXAMPLES = [
  {
    label: "Show me the hotels in Asia",
    event: { type: "curate", region: "Asia", slugs: ["requies-yakushima", "requies-raja-ampat"] },
  },
  {
    label: "What rooms are there in Atacama?",
    event: { type: "focus", slug: "requies-atacama", section: "rooms" },
  },
  {
    label: "Compare Yakushima, Obudu and Lofoten",
    event: { type: "compare", slugs: ["requies-yakushima", "requies-obudu", "requies-lofoten"] },
  },
  {
    label: "Draft an inquiry for a cottage in Obudu",
    event: {
      type: "stage_inquiry",
      slug: "requies-obudu",
      roomType: "Mist Cottage",
      nights: 4,
      guests: 2,
      notes: "Transfer from Calabar, late check-out",
    },
  },
] as const;

let page = initialPageState();

const session = {
  state: "disconnected" as ConciergeConnectionState,
  micEnabled: true,
};

const SESSION_TEXT: Record<ConciergeConnectionState, string> = {
  disconnected: "",
  connecting: "Connecting",
  reconnecting: "The connection dropped. Reconnecting",
  connected: "Connected. Just start talking.",
};

let sessionId = 0;
let micToggleAttempt = 0;
let isDisconnecting = false;
let pendingSessionFocus = false;

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app root element");
}

// Rendered once, so the avatar's media elements and the scroll position survive updates.
app.innerHTML = `
  ${pageHtml()}
  <aside class="concierge" aria-label="Concierge">
    <div class="concierge-panel" id="concierge-panel" hidden>
      <div class="avatar-frame" id="avatar-frame" hidden>
        <div id="avatar-video" aria-label="Concierge video"></div>
      </div>
      <div id="avatar-audio" hidden></div>
      <p class="status" id="concierge-status" role="status"></p>
      <div id="concierge-controls"></div>
    </div>
    <button type="button" class="concierge-toggle" id="concierge-toggle"
      data-action="toggle-concierge" aria-expanded="false" aria-controls="concierge-panel">
      Ask the concierge
    </button>
  </aside>
`;

const panel = document.getElementById("concierge-panel")!;
const toggle = document.getElementById("concierge-toggle")!;
const avatarFrame = document.getElementById("avatar-frame")!;
const avatarVideo = document.getElementById("avatar-video")!;
const avatarAudio = document.getElementById("avatar-audio")!;
const statusLine = document.getElementById("concierge-status")!;
const controls = document.getElementById("concierge-controls")!;

// The client adds and removes the video itself; the frame only shows while there is one.
new MutationObserver(() => {
  avatarFrame.hidden = avatarVideo.querySelector("video, canvas") === null;
}).observe(avatarVideo, { childList: true, subtree: true });

const client = new ConciergeClient({
  tokenEndpoint: "/token",
  roomName: "requies-demo",
  topic: "requies.ui",
  videoContainer: avatarVideo,
  audioContainer: avatarAudio,
  onStateChange: (nextState) => {
    isDisconnecting = false;
    session.state = nextState;
    render();
  },
  onUIEvent: handleEvent,
  onInvalidPayload: () => {
    setStatus("The concierge sent something this page can't show.");
  },
});

function setStatus(text: string): void {
  page = { ...page, status: text };
  render();
}

function handleEvent(event: ConciergeUIEvent): void {
  page = applyEvent(page, event);
  render();
  const target = scrollTarget(event, page);
  if (target) scrollToId(target);
}

function runExample(index: number): void {
  // Goes through the same check as a real message.
  const event = parseConciergeUIEvent(EXAMPLES[index]?.event);
  if (event) handleEvent(event);
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

function inquiryHtml(draft: InquiryDraft): string {
  const details = [plural(draft.guests, "guest")];
  if (draft.nights) details.push(plural(draft.nights, "night"));
  if (draft.checkIn) details.push(`from ${draft.checkIn}`);
  return `
    <section class="inquiry" aria-label="Inquiry draft">
      <h2>Inquiry draft</h2>
      <p>
        <strong>${escapeHtml(draft.roomType)}</strong>, ${escapeHtml(findHotel(draft.slug)?.name ?? draft.slug)}<br />
        ${escapeHtml(details.join(", "))}
      </p>
      ${draft.notes ? `<p>${escapeHtml(draft.notes)}</p>` : ""}
      <p class="quiet">Nothing has been sent, and nothing can be booked.</p>
      <button type="button" id="discard-inquiry" data-action="discard-inquiry">Discard draft</button>
    </section>
  `;
}

function controlsHtml(): string {
  const sessionText = isDisconnecting ? "Ending the conversation" : SESSION_TEXT[session.state];
  const isLive = session.state === "connected" && !isDisconnecting;
  const isActive = session.state !== "disconnected" || isDisconnecting;
  const sessionButton = isActive
    ? `<button type="button" id="session" data-action="disconnect" ${isDisconnecting ? "disabled" : ""}>End conversation</button>`
    : `<button type="button" id="session" class="primary" data-action="connect">Start talking</button>`;
  const micButton = isLive
    ? `<button type="button" id="mic" data-action="toggle-mic">${session.micEnabled ? "Mute microphone" : "Unmute microphone"}</button>`
    : "";

  return `
    ${page.inquiry ? inquiryHtml(page.inquiry) : ""}
    <div class="session-buttons">${sessionButton}${micButton}</div>
    ${sessionText ? `<p class="quiet">${sessionText}</p>` : ""}
    <h2>Or try it without talking</h2>
    <ul class="examples">
      ${EXAMPLES.map(
        ({ label }, index) =>
          `<li><button type="button" id="example-${index}" data-action="example" data-index="${index}">${escapeHtml(label)}</button></li>`
      ).join("")}
    </ul>
  `;
}

function render(): void {
  updatePage(page);
  statusLine.textContent = page.status || "Ask about a place, a room or a meal.";

  const active = document.activeElement;
  const activeId = active instanceof HTMLElement && controls.contains(active) ? active.id : null;
  controls.innerHTML = controlsHtml();

  // Replacing the buttons drops the keyboard focus, so put it back.
  const sessionButton = document.querySelector<HTMLButtonElement>("#session");
  if (pendingSessionFocus && sessionButton && !sessionButton.disabled) {
    pendingSessionFocus = false;
    sessionButton.focus({ preventScroll: true });
  } else if (activeId) {
    document.getElementById(activeId)?.focus({ preventScroll: true });
  }
}

function connect(): void {
  isDisconnecting = false;
  pendingSessionFocus = true;
  page = { ...page, status: "" };
  const currentSession = ++sessionId;
  client.connect(session.micEnabled).catch((err: unknown) => {
    if (currentSession !== sessionId) return;
    console.error("Could not start the conversation", err);
    setStatus("The live concierge isn't available right now. The examples below still work.");
  });
}

function disconnect(): void {
  if (isDisconnecting) return;
  isDisconnecting = true;
  sessionId += 1;
  session.state = "disconnected";
  pendingSessionFocus = true;
  render();
  void client.disconnect().finally(() => {
    isDisconnecting = false;
    render();
  });
}

async function toggleMic(): Promise<void> {
  if (isDisconnecting || session.state !== "connected") return;
  const currentSession = sessionId;
  const attempt = ++micToggleAttempt;
  const next = !session.micEnabled;
  const isStale = () =>
    isDisconnecting || currentSession !== sessionId || attempt !== micToggleAttempt;
  try {
    await client.setMicrophoneEnabled(next);
    if (isStale()) return;
    session.micEnabled = next;
    setStatus(next ? "Your microphone is on." : "Your microphone is muted.");
  } catch (err) {
    if (isStale()) return;
    console.error("Could not change the microphone", err);
    setStatus("The microphone didn't respond. Check that this site is allowed to use it.");
  }
}

function toggleConcierge(): void {
  panel.hidden = !panel.hidden;
  toggle.setAttribute("aria-expanded", String(!panel.hidden));
  document.body.classList.toggle("concierge-open", !panel.hidden);
  toggle.textContent = panel.hidden ? "Ask the concierge" : "Hide";
}

// One listener for every button, because the buttons are replaced on each render.
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLElement>("[data-action]");
  switch (button?.dataset.action) {
    case "toggle-concierge":
      toggleConcierge();
      break;
    case "connect":
      connect();
      break;
    case "disconnect":
      disconnect();
      break;
    case "toggle-mic":
      void toggleMic();
      break;
    case "example":
      runExample(Number(button.dataset.index));
      break;
    case "show-all":
      handleEvent({ type: "curate", slugs: [] });
      break;
    case "close-compare":
      page = { ...page, compareSlugs: [], status: "" };
      render();
      break;
    case "discard-inquiry":
      page = { ...page, inquiry: null, status: "Draft discarded." };
      render();
      break;
  }
});

render();
