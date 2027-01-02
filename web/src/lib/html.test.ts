import { expect, it } from "vitest";
import { escapeHtml } from "./html";

it("escapes every character that could start a tag or end an attribute", () => {
  expect(escapeHtml(`<img src="x" onerror='a&b'>`)).toBe(
    "&lt;img src=&quot;x&quot; onerror=&#39;a&amp;b&#39;&gt;"
  );
});
