"use client";

import { useEffect, useEffectEvent } from "react";
import { getAudioElement } from "@/features/player/audio-element";
import { selectCurrentTrack, usePlayerStore } from "@/features/player/store";
import { formatDuration, toTrackRef } from "@/features/catalog/types";
import type { ActionResult } from "@/lib/result";
import { setRoomPlayback, setRoomTrack } from "../actions";
import { expectedPosition } from "../sync";
import type { RoomStateMessage } from "../types";

const SEEK_DEBOUNCE_MS = 300;

type Props = {
  code: string;
  initialState: RoomStateMessage;
  onState: (state: RoomStateMessage) => void;
  onError: (message: string) => void;
};

const currentTime = () => getAudioElement()?.currentTime ?? 0;

/**
 * Renders nothing. Watches the host's normal player and sends every change to the room:
 * track changes, play/pause and seeks. Calls run one at a time so they arrive in order.
 */
export function HostController({ code, initialState, onState, onError }: Props) {
  const handleResult = useEffectEvent((result: ActionResult<RoomStateMessage>) => {
    if (result.ok) onState(result.data);
    else onError(result.error);
  });
  const getInitialState = useEffectEvent(() => initialState);

  useEffect(() => {
    let chain: Promise<unknown> = Promise.resolve();
    let seekTimer: ReturnType<typeof setTimeout> | undefined;
    let active = true;

    const send = (call: () => Promise<ActionResult<RoomStateMessage>>) => {
      chain = chain
        .then(call)
        .catch((): ActionResult<RoomStateMessage> => ({ ok: false, error: "Couldn’t reach the room. Check your connection." }))
        .then((result) => {
          if (active) handleResult(result);
        });
    };

    const sendPlayback = (isPlaying: boolean, positionSec: number) =>
      send(() => setRoomPlayback(code, { isPlaying, positionSec: Math.max(0, positionSec) }));

    // Coming back to the room page: make the saved state match what the host is doing now.
    const saved = getInitialState();
    const store = usePlayerStore.getState();
    const playing = selectCurrentTrack(store);
    if (playing && store.isPlaying) {
      if (playing.id === saved.trackId) sendPlayback(true, currentTime());
      else send(() => setRoomTrack(code, toTrackRef(playing), currentTime()));
    } else if (saved.isPlaying) {
      sendPlayback(false, expectedPosition(saved, Date.now(), saved.track?.durationSec));
    }

    const unsubscribe = usePlayerStore.subscribe((state, prev) => {
      const track = selectCurrentTrack(state);
      const prevTrack = selectCurrentTrack(prev);

      if (track && track.id !== prevTrack?.id) {
        clearTimeout(seekTimer);
        send(() => setRoomTrack(code, toTrackRef(track), 0));
        return;
      }
      if (!track) {
        if (prevTrack) sendPlayback(false, 0);
        return;
      }
      if (state.isPlaying !== prev.isPlaying) {
        sendPlayback(state.isPlaying, currentTime());
      }
      if (state.seekRequest && state.seekRequest !== prev.seekRequest) {
        const time = state.seekRequest.time;
        // Scrubbing fires many seeks; send only where the host lets go.
        clearTimeout(seekTimer);
        seekTimer = setTimeout(() => sendPlayback(usePlayerStore.getState().isPlaying, time), SEEK_DEBOUNCE_MS);
      }
    });

    return () => {
      active = false;
      clearTimeout(seekTimer);
      unsubscribe();
    };
  }, [code]);

  return null;
}

/** The host's queue, so they can start the room from any song in it. */
export function HostQueuePicker() {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const jumpTo = usePlayerStore((s) => s.jumpTo);

  if (queue.length === 0) {
    return (
      <p className="text-sm text-eggplant-700">
        Your queue is empty. Play something from Browse or Search, then come back here. While this page is open, everything you play is
        shared with the room.
      </p>
    );
  }

  return (
    <ol className="max-h-80 space-y-1 overflow-y-auto" aria-label="Your queue">
      {queue.map((track, index) => {
        const current = index === currentIndex;
        return (
          <li key={`${track.id}-${index}`}>
            <button
              type="button"
              onClick={() => jumpTo(index)}
              aria-current={current ? "true" : undefined}
              aria-label={`Play ${track.title} by ${track.artistName} for the room`}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${current ? "bg-blossom-50" : "hover:bg-eggplant-50"}`}
            >
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-medium ${current ? "text-blossom-700" : "text-eggplant-900"}`}>{track.title}</span>
                <span className="block truncate text-xs text-eggplant-700">{track.artistName}</span>
              </span>
              <span className="text-xs tabular-nums text-eggplant-700">{formatDuration(track.durationSec)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
