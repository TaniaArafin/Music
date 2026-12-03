import { describe, expect, it } from "vitest";
import { shortcutFor } from "../KeyboardShortcuts";

const key = (key: string, extra: Partial<KeyboardEvent> = {}) => ({
  key,
  code: key === " " ? "Space" : key,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...extra,
});

describe("keyboard shortcuts", () => {
  it("maps keys to player actions", () => {
    expect(shortcutFor(key(" "))).toBe("toggle");
    expect(shortcutFor(key("ArrowRight", { shiftKey: true }))).toBe("next");
    expect(shortcutFor(key("ArrowLeft"))).toBe("back");
    expect(shortcutFor(key("/"))).toBe("search");
  });

  it("leaves browser shortcuts alone", () => {
    expect(shortcutFor(key("ArrowLeft", { metaKey: true }))).toBeNull();
    expect(shortcutFor(key("a"))).toBeNull();
  });
});
