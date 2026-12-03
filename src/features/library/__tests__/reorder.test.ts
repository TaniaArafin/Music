import { describe, expect, it } from "vitest";
import { dedupeByKey, isSameSet, moveItem, planReorder } from "../reorder";

describe("moveItem", () => {
  it("moves an item down", () => {
    expect(moveItem(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("moves an item up", () => {
    expect(moveItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
  });

  it("returns an unchanged copy for out-of-range or no-op moves", () => {
    const items = ["a", "b"];
    expect(moveItem(items, 0, 0)).toEqual(["a", "b"]);
    expect(moveItem(items, -1, 0)).toEqual(["a", "b"]);
    expect(moveItem(items, 1, 2)).toEqual(["a", "b"]);
    expect(moveItem(items, 0, 1)).not.toBe(items);
  });

  it("does not mutate the input", () => {
    const items = ["a", "b", "c"];
    moveItem(items, 0, 2);
    expect(items).toEqual(["a", "b", "c"]);
  });
});

describe("isSameSet", () => {
  it("accepts a permutation", () => {
    expect(isSameSet(["a", "b", "c"], ["c", "a", "b"])).toBe(true);
  });

  it("rejects missing, extra or duplicate ids", () => {
    expect(isSameSet(["a", "b", "c"], ["a", "b"])).toBe(false);
    expect(isSameSet(["a", "b"], ["a", "b", "c"])).toBe(false);
    expect(isSameSet(["a", "b", "c"], ["a", "a", "b"])).toBe(false);
    expect(isSameSet(["a", "b", "c"], ["a", "b", "x"])).toBe(false);
  });

  it("treats two empty lists as the same", () => {
    expect(isSameSet([], [])).toBe(true);
  });
});

describe("planReorder", () => {
  it("parks rows on unique negative positions, then writes 0..n-1", () => {
    const plan = planReorder(["c", "a", "b"]);
    expect(plan.temporary).toEqual([
      { id: "c", position: -1 },
      { id: "a", position: -2 },
      { id: "b", position: -3 },
    ]);
    expect(plan.final).toEqual([
      { id: "c", position: 0 },
      { id: "a", position: 1 },
      { id: "b", position: 2 },
    ]);
  });

  it("never reuses a position between the two passes", () => {
    const plan = planReorder(["a", "b", "c", "d"]);
    const temp = new Set(plan.temporary.map((u) => u.position));
    expect(temp.size).toBe(4);
    expect(plan.final.some((u) => temp.has(u.position))).toBe(false);
  });
});

describe("dedupeByKey", () => {
  it("keeps the first occurrence of each key, in order, up to the limit", () => {
    const plays = [
      { track: "a", at: 5 },
      { track: "b", at: 4 },
      { track: "a", at: 3 },
      { track: "c", at: 2 },
      { track: "d", at: 1 },
    ];
    expect(dedupeByKey(plays, (p) => p.track, 3)).toEqual([
      { track: "a", at: 5 },
      { track: "b", at: 4 },
      { track: "c", at: 2 },
    ]);
  });
});
