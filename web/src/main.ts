import "./style.css";
import { AMAN_PROPERTIES, type AmanProperty } from "./data/amanProperties";
import { parseAmanUIEvent, type AmanUIEvent } from "./contracts/events";
import {
  AmanLiveKitConciergeClient,
  type ConciergeConnectionState,
} from "./livekit/client";

interface InquiryDraft {
  slug: string;
  suiteType: string;
  checkIn?: string;
  nights?: number;
  guests: number;
  notes?: string;
}

interface AppState {
  visibleSlugs: string[];
  focusedSlug: string | null;
  focusedSection: string | null;
  compareSlugs: string[];
  inquiryDraft: InquiryDraft | null;
  lastStatus: string;
  connectionState: ConciergeConnectionState;
  connectionDetail: string;
  micEnabled: boolean;
  invalidPayloadCount: number;
}

const state: AppState = {
  visibleSlugs: AMAN_PROPERTIES.map((p) => p.slug),
  focusedSlug: null,
  focusedSection: null,
  compareSlugs: [],
  inquiryDraft: null,
  lastStatus: "Concierge ready (local simulator active)",
  connectionState: "disconnected",
  connectionDetail: "Not connected",
  micEnabled: true,
  invalidPayloadCount: 0,
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) {
  throw new Error("Missing #app root element");
}

// Persistent shell so WebRTC media elements survive UI state re-renders.
app.innerHTML = `
  <div class="layout">
    <section id="gallery-pane" class="main-pane"></section>
    <aside class="concierge-pane">
      <div class="avatar-frame">
        <div id="avatar-video" aria-label="Interactive avatar video"></div>
        <div id="avatar-placeholder">
          <strong>Interactive Avatar Slot</strong>
          <div class="notice" style="margin-top: 0.4rem;">
            LiveKit + Synthesia WebRTC stream mounts here
          </div>
        </div>
      </div>
      <div id="avatar-audio" hidden></div>
      <div id="concierge-controls"></div>
    </aside>
  </div>
`;

const galleryPane = document.getElementById("gallery-pane")!;
const avatarVideoEl = document.getElementById("avatar-video")!;
const avatarAudioEl = document.getElementById("avatar-audio")!;
const avatarPlaceholderEl = document.getElementById("avatar-placeholder")!;
const controlsPane = document.getElementById("concierge-controls")!;

const livekitClient = new AmanLiveKitConciergeClient({
  tokenEndpoint: "/token",
  roomName: "aman-concierge-demo",
  topic: "aman.ui",
  videoContainer: avatarVideoEl,
  audioContainer: avatarAudioEl,
  onStateChange: (nextState, detail) => {
    state.connectionState = nextState;
    state.connectionDetail = detail ?? nextState;
    avatarPlaceholderEl.hidden = nextState === "connected";
    render();
  },
  onUIEvent: (event) => {
    applyValidatedUIEvent(event);
  },
  onInvalidPayload: (_rawText, topic) => {
    state.invalidPayloadCount += 1;
    state.lastStatus = `Ignored invalid payload${topic ? ` on ${topic}` : ""} (${state.invalidPayloadCount})`;
    render();
  },
});

function applyValidatedUIEvent(event: AmanUIEvent): void {
  switch (event.type) {
    case "curate": {
      const allowed = new Set(AMAN_PROPERTIES.map((p) => p.slug));
      const next = event.slugs.filter((s) => allowed.has(s));
      state.visibleSlugs = next.length > 0 ? next : AMAN_PROPERTIES.map((p) => p.slug);
      state.lastStatus = `Curated ${state.visibleSlugs.length} sanctuaries`;
      break;
    }
    case "focus": {
      state.focusedSlug = event.slug;
      state.focusedSection = event.section ?? "overview";
      if (!state.visibleSlugs.includes(event.slug)) {
        state.visibleSlugs = [...state.visibleSlugs, event.slug];
      }
      state.lastStatus = `Focused ${event.slug} (${state.focusedSection})`;
      break;
    }
    case "compare": {
      state.compareSlugs = event.slugs;
      state.lastStatus = `Comparing ${event.slugs.length} sanctuaries`;
      break;
    }
    case "stage_inquiry": {
      state.inquiryDraft = {
        slug: event.slug,
        suiteType: event.suiteType,
        checkIn: event.checkIn,
        nights: event.nights,
        guests: event.guests,
        notes: event.notes,
      };
      state.focusedSlug = event.slug;
      state.lastStatus = `Staged inquiry for ${event.slug} (awaiting confirmation)`;
      break;
    }
  }

  render();
}

function applyUIEvent(raw: unknown): void {
  const event: AmanUIEvent | null = parseAmanUIEvent(raw);
  if (!event) {
    state.lastStatus = "Ignored malformed UI event";
    render();
    return;
  }
  applyValidatedUIEvent(event);
}

function findProperty(slug: string): AmanProperty | undefined {
  return AMAN_PROPERTIES.find((p) => p.slug === slug);
}

function render(): void {
  const activeId =
    document.activeElement instanceof HTMLElement ? document.activeElement.id : null;

  const visible = AMAN_PROPERTIES.filter((p) => state.visibleSlugs.includes(p.slug));
  const compared = state.compareSlugs
    .map(findProperty)
    .filter((p): p is AmanProperty => Boolean(p));

  const draftProperty = state.inquiryDraft
    ? findProperty(state.inquiryDraft.slug)
    : undefined;

  galleryPane.innerHTML = `
    <div class="eyebrow">Independent Concept Prototype</div>
    <h1>Aman Sanctuary Concierge</h1>
    <p class="subtitle">
      Interactive voice-and-avatar UI prototype. Commands arrive over a typed LiveKit
      data channel and can only curate, focus, compare, or stage an inquiry draft.
    </p>

    <div class="grid">
      ${visible
        .map((p) => {
          const isFocused = state.focusedSlug === p.slug;
          return `
            <article class="card ${isFocused ? "is-focused" : ""}" data-slug="${p.slug}">
              <div class="eyebrow">${p.region} · ${p.setting}</div>
              <h2>${p.name}</h2>
              <div class="meta">${p.location} · Best: ${p.bestSeason}</div>
              <p>${p.tagline}</p>
              ${isFocused && state.focusedSection ? `<div class="notice">Section: ${state.focusedSection}</div>` : ""}
            </article>
          `;
        })
        .join("")}
    </div>

    ${
      compared.length > 0
        ? `
      <section class="compare-strip">
        <div class="eyebrow">Side-by-Side Comparison</div>
        <div class="grid" style="margin-top: 0.75rem;">
          ${compared
            .map(
              (p) => `
            <div class="card">
              <strong>${p.name}</strong>
              <div class="meta">${p.location}</div>
              <div class="notice">Suites: ${p.suites.join(", ")}</div>
            </div>
          `
            )
            .join("")}
        </div>
      </section>
    `
        : ""
    }
  `;

  const isLive = state.connectionState === "connected";
  const isBusy =
    state.connectionState === "connecting" || state.connectionState === "reconnecting";

  controlsPane.innerHTML = `
    <div class="sim-controls">
      <div class="eyebrow">LiveKit Session · ${state.connectionState}</div>
      <div class="notice">${state.connectionDetail}</div>
      ${
        isLive || isBusy
          ? `<button id="lk-disconnect">Disconnect</button>`
          : `<button id="lk-connect" class="primary">Connect Concierge</button>`
      }
      <button id="lk-mic" ${!isLive ? "disabled" : ""}>
        ${state.micEnabled ? "Mute Microphone" : "Unmute Microphone"}
      </button>
    </div>

    <div class="notice" style="margin-top: 1rem;">${state.lastStatus}</div>

    <div class="sim-controls" style="margin-top: 1rem;">
      <div class="eyebrow">Offline Simulator</div>
      <button id="sim-curate">Curate Asia (Tokyo & Kyoto)</button>
      <button id="sim-focus">Focus Amangiri (Pavilions)</button>
      <button id="sim-compare">Compare Tokyo, Kyoto & Amanzoe</button>
      <button id="sim-stage" class="primary">Stage Kyoto Inquiry Draft</button>
      <button id="sim-reset">Reset All Sanctuaries</button>
    </div>

    <div class="drawer" style="margin-top: 1rem;">
      <div class="eyebrow">Staged Inquiry (Human Approval Required)</div>
      ${
        state.inquiryDraft
          ? `
        <p style="margin: 0.5rem 0;">
          <strong>${draftProperty?.name ?? state.inquiryDraft.slug}</strong><br />
          ${state.inquiryDraft.suiteType} · ${state.inquiryDraft.guests} guests
          ${state.inquiryDraft.nights ? `· ${state.inquiryDraft.nights} nights` : ""}
        </p>
        ${state.inquiryDraft.notes ? `<div class="notice">Notes: ${state.inquiryDraft.notes}</div>` : ""}
        <button id="confirm-inquiry" class="primary" style="margin-top: 0.75rem; width: 100%;">
          Review & Request Concierge Callback
        </button>
      `
          : `<p class="notice">No itinerary staged yet.</p>`
      }
    </div>
  `;

  document.getElementById("lk-connect")?.addEventListener("click", () => {
    void livekitClient.connect(state.micEnabled).catch((err) => {
      state.lastStatus = err instanceof Error ? err.message : "Failed to connect";
      render();
    });
  });

  document.getElementById("lk-disconnect")?.addEventListener("click", () => {
    void livekitClient.disconnect();
  });

  document.getElementById("lk-mic")?.addEventListener("click", () => {
    const next = !state.micEnabled;
    state.micEnabled = next;
    void livekitClient.setMicrophoneEnabled(next);
    state.lastStatus = next ? "Microphone enabled" : "Microphone muted";
    render();
  });

  document.getElementById("sim-curate")?.addEventListener("click", () => {
    applyUIEvent({
      type: "curate",
      region: "Asia",
      slugs: ["aman-tokyo", "aman-kyoto"],
    });
  });

  document.getElementById("sim-focus")?.addEventListener("click", () => {
    applyUIEvent({
      type: "focus",
      slug: "amangiri",
      section: "pavilions",
    });
  });

  document.getElementById("sim-compare")?.addEventListener("click", () => {
    applyUIEvent({
      type: "compare",
      slugs: ["aman-tokyo", "aman-kyoto", "amanzoe"],
    });
  });

  document.getElementById("sim-stage")?.addEventListener("click", () => {
    applyUIEvent({
      type: "stage_inquiry",
      slug: "aman-kyoto",
      suiteType: "Hotaru Pavilion",
      nights: 4,
      guests: 2,
      notes: "Private transfer from Osaka/Kyoto station, late check-out",
    });
  });

  document.getElementById("sim-reset")?.addEventListener("click", () => {
    state.visibleSlugs = AMAN_PROPERTIES.map((p) => p.slug);
    state.focusedSlug = null;
    state.focusedSection = null;
    state.compareSlugs = [];
    state.lastStatus = "Reset gallery";
    render();
  });

  document.getElementById("confirm-inquiry")?.addEventListener("click", () => {
    state.lastStatus = "Callback request queued locally (no external booking sent)";
    render();
  });

  if (activeId) {
    document.getElementById(activeId)?.focus();
  }
}

render();