import { describe, expect, it } from "vitest";
import { generateRoomCode, isRoomCode, normalizeRoomCode, ROOM_CODE_ALPHABET, roomChannel } from "../code";

describe("room codes", () => {
  it("generates 6 unambiguous uppercase characters", () => {
    let i = 0;
    const code = generateRoomCode((max) => i++ % max);
    expect(code).toBe("ABCDEF");
    expect(isRoomCode(code)).toBe(true);
    expect(ROOM_CODE_ALPHABET).not.toMatch(/[01OIL]/);
  });

  it("covers the whole alphabet", () => {
    const code = generateRoomCode((max) => max - 1);
    expect(code).toBe("999999");
  });

  it("normalizes typed codes", () => {
    expect(normalizeRoomCode(" k7q-p2m ")).toBe("K7QP2M");
    expect(isRoomCode("K7QP2M")).toBe(true);
    expect(isRoomCode("K7QP2")).toBe(false);
    expect(isRoomCode("K7QP0M")).toBe(false);
  });

  it("maps a code to its channel", () => {
    expect(roomChannel("K7QP2M")).toBe("room:K7QP2M");
  });
});
