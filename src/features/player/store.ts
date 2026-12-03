import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { TrackDTO } from "@/features/catalog/types";

export type RepeatMode = "off" | "all" | "one";

export const MAX_FAILURES_IN_A_ROW = 3;

type PlayerState = {
  queue: TrackDTO[];
  /** The queue in its original order, kept so shuffle can be turned off again. */
  originalQueue: TrackDTO[];
  currentIndex: number;
  isPlaying: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  /** Set by seek(); AudioEngine applies it. The nonce makes repeated seeks to the same time work. */
  seekRequest: { time: number; nonce: number } | null;
  failuresInARow: number;
  /** Shown as a toast by the player bar. */
  notice: { message: string; nonce: number } | null;
  /** When a Listen Together room drives playback, listeners can't use the controls. */
  controlledBy: "room" | null;
};

type PlayerActions = {
  playTrack: (track: TrackDTO) => void;
  playQueue: (tracks: TrackDTO[], startIndex?: number) => void;
  addToQueue: (track: TrackDTO) => void;
  playNext: (track: TrackDTO) => void;
  removeFromQueue: (index: number) => void;
  jumpTo: (index: number) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  /** Restarts the song when more than 3 seconds have played, otherwise goes to the previous song. */
  prev: (currentTime?: number) => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setControlledBy: (controller: PlayerState["controlledBy"]) => void;
  /** Called by AudioEngine. */
  handleEnded: () => void;
  handleError: () => void;
  handlePlaying: () => void;
  setPlayingFromElement: (isPlaying: boolean) => void;
};

export type PlayerStore = PlayerState & PlayerActions;

export const initialPlayerState: PlayerState = {
  queue: [],
  originalQueue: [],
  currentIndex: -1,
  isPlaying: false,
  shuffle: false,
  repeat: "off",
  volume: 0.8,
  seekRequest: null,
  failuresInARow: 0,
  notice: null,
  controlledBy: null,
};

export function shuffleTracks<T>(items: T[], random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Keeps the current song first and shuffles the rest of the queue. */
function shuffledAround(queue: TrackDTO[], currentIndex: number): TrackDTO[] {
  if (currentIndex < 0) return shuffleTracks(queue);
  const current = queue[currentIndex];
  const rest = queue.filter((_, i) => i !== currentIndex);
  return [current, ...shuffleTracks(rest)];
}

let nonce = 0;
const nextNonce = () => ++nonce;

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      ...initialPlayerState,

      playTrack: (track) =>
        set({ queue: [track], originalQueue: [track], currentIndex: 0, isPlaying: true, failuresInARow: 0 }),

      playQueue: (tracks, startIndex = 0) => {
        if (tracks.length === 0) return;
        const start = Math.min(Math.max(startIndex, 0), tracks.length - 1);
        if (get().shuffle) {
          set({ queue: shuffledAround(tracks, start), originalQueue: tracks, currentIndex: 0, isPlaying: true, failuresInARow: 0 });
        } else {
          set({ queue: tracks, originalQueue: tracks, currentIndex: start, isPlaying: true, failuresInARow: 0 });
        }
      },

      addToQueue: (track) => {
        const { queue, originalQueue, currentIndex } = get();
        if (currentIndex < 0) return get().playTrack(track);
        set({ queue: [...queue, track], originalQueue: [...originalQueue, track], notice: { message: `Added “${track.title}” to the queue`, nonce: nextNonce() } });
      },

      playNext: (track) => {
        const { queue, originalQueue, currentIndex } = get();
        if (currentIndex < 0) return get().playTrack(track);
        const updated = [...queue];
        updated.splice(currentIndex + 1, 0, track);
        set({ queue: updated, originalQueue: [...originalQueue, track], notice: { message: `“${track.title}” plays next`, nonce: nextNonce() } });
      },

      removeFromQueue: (index) => {
        const { queue, currentIndex, originalQueue } = get();
        if (index < 0 || index >= queue.length || index === currentIndex) return;
        const removed = queue[index];
        set({
          queue: queue.filter((_, i) => i !== index),
          originalQueue: originalQueue.filter((t) => t !== removed),
          currentIndex: index < currentIndex ? currentIndex - 1 : currentIndex,
        });
      },

      jumpTo: (index) => {
        if (index < 0 || index >= get().queue.length) return;
        set({ currentIndex: index, isPlaying: true, failuresInARow: 0 });
      },

      toggle: () => {
        if (get().currentIndex < 0) return;
        set({ isPlaying: !get().isPlaying });
      },
      play: () => {
        if (get().currentIndex < 0) return;
        set({ isPlaying: true });
      },
      pause: () => set({ isPlaying: false }),

      next: () => {
        const { queue, currentIndex, repeat } = get();
        if (queue.length === 0) return;
        if (currentIndex < queue.length - 1) return set({ currentIndex: currentIndex + 1, isPlaying: true });
        if (repeat === "all") return set({ currentIndex: 0, isPlaying: true });
        set({ isPlaying: false });
      },

      prev: (currentTime = 0) => {
        const { currentIndex, queue, repeat } = get();
        if (queue.length === 0) return;
        if (currentTime > 3 || (currentIndex === 0 && repeat !== "all")) return get().seek(0);
        const previous = currentIndex === 0 ? queue.length - 1 : currentIndex - 1;
        set({ currentIndex: previous, isPlaying: true });
      },

      seek: (time) => set({ seekRequest: { time: Math.max(0, time), nonce: nextNonce() } }),

      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)) }),

      toggleShuffle: () => {
        const { shuffle, queue, originalQueue, currentIndex } = get();
        if (!shuffle) {
          return set({ shuffle: true, queue: shuffledAround(queue, currentIndex), currentIndex: currentIndex < 0 ? -1 : 0 });
        }
        const current = queue[currentIndex];
        const restored = originalQueue.length ? originalQueue : queue;
        const index = current ? restored.indexOf(current) : -1;
        set({ shuffle: false, queue: restored, currentIndex: index >= 0 ? index : currentIndex });
      },

      cycleRepeat: () => {
        const order: RepeatMode[] = ["off", "all", "one"];
        set({ repeat: order[(order.indexOf(get().repeat) + 1) % order.length] });
      },

      setControlledBy: (controller) => set({ controlledBy: controller }),

      handleEnded: () => {
        // In a Listen Together room the host decides what plays next.
        if (get().controlledBy) return set({ isPlaying: false });
        if (get().repeat === "one") {
          get().seek(0);
          return set({ isPlaying: true });
        }
        get().next();
      },

      handleError: () => {
        const failures = get().failuresInARow + 1;
        if (failures >= MAX_FAILURES_IN_A_ROW) {
          return set({
            failuresInARow: failures,
            isPlaying: false,
            notice: { message: "Several songs failed to play, so playback stopped.", nonce: nextNonce() },
          });
        }
        set({ failuresInARow: failures, notice: { message: "This song couldn’t be played. Skipping to the next one.", nonce: nextNonce() } });
        get().next();
      },

      handlePlaying: () => {
        if (get().failuresInARow !== 0) set({ failuresInARow: 0 });
      },

      setPlayingFromElement: (isPlaying) => {
        if (get().isPlaying !== isPlaying) set({ isPlaying });
      },
    }),
    {
      name: "music-io-player",
      storage: createJSONStorage(() => localStorage),
      // Only the queue and preferences are saved. Playback never starts on its own after a reload.
      partialize: (s) => ({
        queue: s.queue,
        originalQueue: s.originalQueue,
        currentIndex: s.currentIndex,
        volume: s.volume,
        shuffle: s.shuffle,
        repeat: s.repeat,
      }),
      skipHydration: true,
    },
  ),
);

export const selectCurrentTrack = (s: PlayerStore): TrackDTO | null => s.queue[s.currentIndex] ?? null;
