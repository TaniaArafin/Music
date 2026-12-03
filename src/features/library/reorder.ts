// Pure helpers for reordering a playlist. No database code here, so they are easy to test.

/** Returns a copy of `items` with the item at `from` moved to `to`. Out-of-range moves return a plain copy. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  if (from === to || from < 0 || to < 0 || from >= copy.length || to >= copy.length) return copy;
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

/** True when `next` holds exactly the same ids as `current` (same length, no duplicates, nothing missing). */
export function isSameSet(current: readonly string[], next: readonly string[]): boolean {
  if (current.length !== next.length) return false;
  const remaining = new Set(current);
  if (remaining.size !== current.length) return false;
  for (const id of next) {
    if (!remaining.delete(id)) return false;
  }
  return remaining.size === 0;
}

export type PositionUpdate = { id: string; position: number };

/**
 * Plans the two passes needed to rewrite every position.
 *
 * PlaylistTrack has @@unique([playlistId, position]), so writing the final positions directly
 * could collide halfway (moving row A to 2 while row B still holds 2). The first pass parks every
 * row on its own negative position, which no real row uses; the second pass writes 0..n-1.
 */
export function planReorder(orderedIds: readonly string[]): { temporary: PositionUpdate[]; final: PositionUpdate[] } {
  return {
    temporary: orderedIds.map((id, index) => ({ id, position: -(index + 1) })),
    final: orderedIds.map((id, index) => ({ id, position: index })),
  };
}

/** Keeps the first (newest) play of each track, in the given order, up to `limit` entries. */
export function dedupeByKey<T>(items: readonly T[], key: (item: T) => string, limit: number): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    const k = key(item);
    if (seen.has(k)) continue;
    seen.add(k);
    result.push(item);
    if (result.length >= limit) break;
  }
  return result;
}
