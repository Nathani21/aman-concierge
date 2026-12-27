import { describe, it, expect } from "vitest";
import { parseAmanUIEvent } from "./events";

describe("parseAmanUIEvent", () => {
  it("parses valid curate event", () => {
    const ev = parseAmanUIEvent({
      type: "curate",
      region: "Asia",
      slugs: ["aman-tokyo", "aman-kyoto"],
    });
    expect(ev).toEqual({
      type: "curate",
      region: "Asia",
      setting: undefined,
      slugs: ["aman-tokyo", "aman-kyoto"],
    });
  });

  it("caps compare list to 3 properties", () => {
    const ev = parseAmanUIEvent({
      type: "compare",
      slugs: ["aman-tokyo", "aman-kyoto", "amangiri", "amanpuri"],
    });
    expect(ev?.type).toBe("compare");
    if (ev?.type === "compare") expect(ev.slugs).toHaveLength(3);
  });

  it("rejects unknown or malformed payloads", () => {
    expect(parseAmanUIEvent({ type: "delete_all" })).toBeNull();
    expect(parseAmanUIEvent(null)).toBeNull();
    expect(
      parseAmanUIEvent({ type: "stage_inquiry", slug: "aman-tokyo", guests: 0 })
    ).toBeNull();
  });
});