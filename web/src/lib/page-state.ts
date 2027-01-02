import type { ConciergeUIEvent, SectionName } from "../contracts/events";
import { HOTELS, findHotel } from "../data/hotels";

export type InquiryDraft = Omit<Extract<ConciergeUIEvent, { type: "stage_inquiry" }>, "type">;

/** Everything the concierge can change on the page. */
export interface PageState {
  visibleSlugs: string[];
  focus: { slug: string; section: SectionName } | null;
  compareSlugs: string[];
  inquiry: InquiryDraft | null;
  status: string;
}

export const COMPARE_ID = "compare";

const ALL_SLUGS = HOTELS.map((hotel) => hotel.slug);

export function initialPageState(): PageState {
  return {
    visibleSlugs: ALL_SLUGS,
    focus: null,
    compareSlugs: [],
    inquiry: null,
    status: "",
  };
}

export function sectionId(slug: string, section: SectionName): string {
  return section === "overview" ? slug : `${slug}-${section}`;
}

function hotelName(slug: string): string {
  return findHotel(slug)?.name ?? slug;
}

function joinNames(names: string[]): string {
  return new Intl.ListFormat("en-GB", { type: "conjunction" }).format(names);
}

/** Asking about a hotel outside the filter means the visitor has moved on, so drop the filter. */
function withVisible(visibleSlugs: string[], slug: string): string[] {
  return visibleSlugs.includes(slug) ? visibleSlugs : ALL_SLUGS;
}

/** Returns the page after an event that parseConciergeUIEvent has already checked. */
export function applyEvent(state: PageState, event: ConciergeUIEvent): PageState {
  switch (event.type) {
    case "curate": {
      const visibleSlugs =
        event.slugs.length > 0
          ? ALL_SLUGS.filter((slug) => event.slugs.includes(slug))
          : ALL_SLUGS;
      const keepFocus = state.focus !== null && visibleSlugs.includes(state.focus.slug);
      return {
        ...state,
        visibleSlugs,
        focus: keepFocus ? state.focus : null,
        status:
          visibleSlugs.length === ALL_SLUGS.length
            ? "Showing every hotel."
            : `Showing ${joinNames(visibleSlugs.map(hotelName))}.`,
      };
    }
    case "focus": {
      const section = event.section ?? "overview";
      const name = hotelName(event.slug);
      return {
        ...state,
        visibleSlugs: withVisible(state.visibleSlugs, event.slug),
        focus: { slug: event.slug, section },
        status: section === "overview" ? `Showing ${name}.` : `Showing ${section} at ${name}.`,
      };
    }
    case "compare":
      return {
        ...state,
        compareSlugs: event.slugs,
        status: `Comparing ${joinNames(event.slugs.map(hotelName))}.`,
      };
    case "stage_inquiry": {
      const { type: _type, ...inquiry } = event;
      return {
        ...state,
        visibleSlugs: withVisible(state.visibleSlugs, event.slug),
        focus: { slug: event.slug, section: "rooms" },
        inquiry,
        status: `Drafted an inquiry for ${event.roomType} at ${hotelName(event.slug)}.`,
      };
    }
  }
}

/** The id of the element an event should bring into view, or null to stay put. */
export function scrollTarget(event: ConciergeUIEvent, next: PageState): string | null {
  switch (event.type) {
    case "curate":
      return next.visibleSlugs.length === ALL_SLUGS.length ? null : next.visibleSlugs[0];
    case "focus":
      return sectionId(event.slug, event.section ?? "overview");
    case "compare":
      return COMPARE_ID;
    case "stage_inquiry":
      return sectionId(event.slug, "rooms");
  }
}
