import { describe, it, expect } from "vitest";
import { parseDataChannelEvent } from "./client";

const encoder = new TextEncoder();

describe("parseDataChannelEvent", () => {
  it("accepts a valid curate payload", () => {
    const bytes = encoder.encode(
      JSON.stringify({ type: "curate", region: "Asia", slugs: ["aman-kyoto"] })
    );
    const { event } = parseDataChannelEvent(bytes);
    expect(event).toEqual({
      type: "curate",
      region: "Asia",
      setting: undefined,
      slugs: ["aman-kyoto"],
    });
  });

  it("rejects malformed JSON and unapproved event types", () => {
    expect(parseDataChannelEvent(encoder.encode("{bad json")).event).toBeNull();
    expect(
      parseDataChannelEvent(encoder.encode(JSON.stringify({ type: "charge_card" }))).event
    ).toBeNull();
  });
});