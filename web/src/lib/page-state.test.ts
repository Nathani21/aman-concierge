import { describe, expect, it } from "vitest";
import type { ConciergeUIEvent } from "../contracts/events";
import { HOTELS } from "../data/hotels";
import { applyEvent, initialPageState, scrollTarget, type PageState } from "./page-state";

function run(...events: ConciergeUIEvent[]): PageState {
  return events.reduce(applyEvent, initialPageState());
}

const asia: ConciergeUIEvent = {
  type: "curate",
  slugs: ["requies-yakushima", "requies-raja-ampat"],
};

describe("applyEvent", () => {
  it("filters in the page's order and names the hotels", () => {
    const state = run(asia);
    expect(state.visibleSlugs).toEqual(["requies-raja-ampat", "requies-yakushima"]);
    expect(state.status).toBe("Showing Requies Raja Ampat and Requies Yakushima.");
  });

  it("shows every hotel again for an empty list", () => {
    expect(run(asia, { type: "curate", slugs: [] }).visibleSlugs).toHaveLength(HOTELS.length);
  });

  it("drops the focus when a filter leaves that hotel out, and keeps it otherwise", () => {
    expect(run({ type: "focus", slug: "requies-obudu" }, asia).focus).toBeNull();
    expect(run({ type: "focus", slug: "requies-yakushima" }, asia).focus?.slug).toBe(
      "requies-yakushima"
    );
  });

  it("clears the filter for a hotel outside it, and keeps it for one inside", () => {
    expect(run(asia, { type: "focus", slug: "requies-yakushima" }).visibleSlugs).toHaveLength(2);
    const state = run(asia, { type: "focus", slug: "requies-obudu", section: "dining" });
    expect(state.visibleSlugs).toHaveLength(HOTELS.length);
    expect(state.status).toBe("Showing dining at Requies Obudu.");
  });

  it("keeps an inquiry draft and points at that hotel's rooms", () => {
    const state = run({
      type: "stage_inquiry",
      slug: "requies-obudu",
      roomType: "Mist Cottage",
      guests: 2,
    });
    expect(state.inquiry).toEqual({ slug: "requies-obudu", roomType: "Mist Cottage", guests: 2 });
    expect(state.focus).toEqual({ slug: "requies-obudu", section: "rooms" });
  });
});

describe("scrollTarget", () => {
  const target = (event: ConciergeUIEvent) => scrollTarget(event, run(event));

  it("lands on exactly what was asked for", () => {
    expect(target({ type: "focus", slug: "requies-atacama", section: "wellness" })).toBe(
      "requies-atacama-wellness"
    );
    expect(target({ type: "focus", slug: "requies-atacama" })).toBe("requies-atacama");
    expect(target(asia)).toBe("requies-raja-ampat");
    expect(target({ type: "compare", slugs: ["requies-obudu", "requies-atacama"] })).toBe(
      "compare"
    );
  });

  it("stays put when the filter is cleared", () => {
    expect(target({ type: "curate", slugs: [] })).toBeNull();
  });
});
