"use client";

import { useSyncExternalStore } from "react";
import { getAudioElement, onAudioElement } from "./audio-element";

// Reads time straight from the audio element, so only the components that show the time
// re-render several times a second, not the whole app.

const EVENTS = ["timeupdate", "durationchange", "loadedmetadata", "seeked", "emptied"] as const;

function subscribe(onChange: () => void) {
  let current: HTMLAudioElement | null = null;
  const attach = (audio: HTMLAudioElement | null) => {
    EVENTS.forEach((e) => current?.removeEventListener(e, onChange));
    current = audio;
    EVENTS.forEach((e) => current?.addEventListener(e, onChange));
    onChange();
  };
  attach(getAudioElement());
  const stop = onAudioElement(attach);
  return () => {
    stop();
    EVENTS.forEach((e) => current?.removeEventListener(e, onChange));
  };
}

export function useCurrentTime(): number {
  return useSyncExternalStore(subscribe, () => getAudioElement()?.currentTime ?? 0, () => 0);
}

export function useDuration(): number {
  return useSyncExternalStore(
    subscribe,
    () => {
      const d = getAudioElement()?.duration ?? 0;
      return Number.isFinite(d) ? d : 0;
    },
    () => 0,
  );
}
