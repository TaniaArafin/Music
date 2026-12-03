import { create } from "zustand";

// What this browser knows about the user's likes. Shared by every LikeButton, so liking a
// song in one list also updates it in any other list on screen. Pages that already know
// the liked state pass it in as props; this store only holds what was learned since.
type LikesState = {
  /** null until a track list has asked the server. */
  signedIn: boolean | null;
  /** TrackDTO id -> liked. Missing means "not known here". */
  liked: Record<string, boolean>;
  setLiked: (trackId: string, liked: boolean) => void;
  /** Records the server's answer for a batch of tracks. */
  load: (trackIds: string[], likedIds: string[], signedIn: boolean) => void;
};

export const useLikesStore = create<LikesState>()((set) => ({
  signedIn: null,
  liked: {},
  setLiked: (trackId, liked) => set((s) => ({ liked: { ...s.liked, [trackId]: liked } })),
  load: (trackIds, likedIds, signedIn) =>
    set((s) => {
      const likedSet = new Set(likedIds);
      const liked = { ...s.liked };
      for (const id of trackIds) liked[id] = likedSet.has(id);
      return { signedIn, liked };
    }),
}));
