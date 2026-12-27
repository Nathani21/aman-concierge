import "./style.css";
import { AMAN_PROPERTIES, type AmanProperty } from "./data/amanProperties";
import { parseAmanUIEvent, type AmanUIEvent } from "./contracts/events";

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
}

const state: AppState = {
  visibleSlugs: AMAN_PROPERTIES.map((p) => p.slug),
  focusedSlug: null,
  focusedSection: null,
  compareSlugs: [],
  inquiryDraft: null,
  lastStatus: "Concierge ready (local event simulator active)",
};

function applyUIEvent(raw: unknown): void {
  const event: AmanUIEvent | null = parseAmanUIEvent(raw);
  if (!event) {
    state.lastStatus = "Ignored malformed UI event";
    render();
    return;
  }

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

function findProperty(slug: string): AmanProperty | undefined {
  return AMAN_PROPERTIES.find((p) => p.slug === slug);
}

function render(): void {
  const activeId =
  document.activeElement instanceof HTMLElement ? document.activeElement.id : null;
  
  const app = document.querySelector<HTMLDivElement>("#app");
  if (!app) return;

  const visible = AMAN_PROPERTIES.filter((p) => state.visibleSlugs.includes(p.slug));
  const compared = state.compareSlugs
    .map(findProperty)
    .filter((p): p is AmanProperty => Boolean(p));

  const draftProperty = state.inquiryDraft
    ? findProperty(state.inquiryDraft.slug)
    : undefined;

  app.innerHTML = `
    <div class="layout">
      <section class="main-pane">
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
      </section>

      <aside class="concierge-pane">
        <div class="avatar-frame">
          <div>
            <strong>Interactive Avatar Slot</strong>
            <div class="notice" style="margin-top: 0.4rem;">
              LiveKit + Synthesia WebRTC stream mounts here
            </div>
          </div>
        </div>

        <div class="notice">${state.lastStatus}</div>

        <div class="sim-controls">
          <div class="eyebrow">Simulate Data-Channel Events</div>
          <button id="sim-curate">Curate Asia (Tokyo & Kyoto)</button>
          <button id="sim-focus">Focus Amangiri (Pavilions)</button>
          <button id="sim-compare">Compare Tokyo, Kyoto & Amanzoe</button>
          <button id="sim-stage" class="primary">Stage Kyoto Inquiry Draft</button>
          <button id="sim-reset">Reset All Sanctuaries</button>
        </div>

        <div class="drawer">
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
      </aside>
    </div>
  `;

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