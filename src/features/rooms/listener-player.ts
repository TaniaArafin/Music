import { getAudioElement } from "@/features/player/audio-element";
import { selectCurrentTrack, usePlayerStore } from "@/features/player/store";
import { expectedPosition, needsResync } from "./sync";
import type { RoomStateMessage } from "./types";

// How a listener's player follows the room. The store does the actual playing.

/** Loads the room's track if needed, then plays or pauses to match. */
export function applyRoomState(state: RoomStateMessage, serverNow: number) {
  const store = usePlayerStore.getState();
  if (!state.track) {
    store.pause();
    return;
  }
  if (selectCurrentTrack(store)?.id !== state.track.id) {
    store.playTrack(state.track);
    store.seek(expectedPosition(state, serverNow, state.track.durationSec));
  }
  if (state.isPlaying) store.play();
  else store.pause();
  resyncAudio(state, serverNow);
}

/** Seeks when the audio drifted more than the threshold from where the host is. */
export function resyncAudio(state: RoomStateMessage, serverNow: number) {
  const audio = getAudioElement();
  if (!state.track || !audio || audio.seeking || audio.readyState < 1) return;
  if (audio.dataset.trackId !== state.track.id) return;
  const duration = Number.isFinite(audio.duration) ? audio.duration : state.track.durationSec;
  const expected = expectedPosition(state, serverNow, duration);
  if (needsResync(audio.currentTime, expected)) usePlayerStore.getState().seek(expected);
}

export function pausePlayer() {
  usePlayerStore.getState().pause();
}
