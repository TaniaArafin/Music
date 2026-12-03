"use client";

import { useEffect, useRef } from "react";
import { toTrackRef } from "@/features/catalog/types";
import { playableUrl } from "./playable-url";
import { setAudioElement } from "./audio-element";
import { recordPlay } from "./actions";
import { selectCurrentTrack, usePlayerStore } from "./store";

const HISTORY_AFTER_SEC = 30;


// The only code that touches the <audio> element. It applies store changes to the element
// and reports element events back to the store.
export function AudioEngine() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const track = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const seekRequest = usePlayerStore((s) => s.seekRequest);
  const listenedRef = useRef({ trackId: "", seconds: 0, lastTime: 0, recorded: false });

  // Restore the saved queue and volume after the first render, so server and client HTML match.
  useEffect(() => {
    void usePlayerStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    setAudioElement(audioRef.current);
    return () => setAudioElement(null);
  }, []);

  // Load a new song when the current track changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!track) {
      audio.removeAttribute("src");
      audio.load();
      return;
    }
    if (audio.dataset.trackId !== track.id) {
      audio.dataset.trackId = track.id;
      audio.src = playableUrl(track);
      listenedRef.current = { trackId: track.id, seconds: 0, lastTime: 0, recorded: false };
    }
  }, [track]);

  // Play or pause.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (isPlaying) {
      audio.play().catch((error: unknown) => {
        // Browsers block autoplay until the user interacts with the page.
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          usePlayerStore.getState().setPlayingFromElement(false);
        }
      });
    } else {
      audio.pause();
    }
  }, [isPlaying, track]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (audioRef.current && seekRequest) audioRef.current.currentTime = seekRequest.time;
  }, [seekRequest]);

  // Lock screen and media keys.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    if (!track) {
      session.metadata = null;
      return;
    }
    session.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artistName,
      album: track.albumName ?? "",
      artwork: track.coverUrl ? [{ src: track.coverUrl, sizes: "300x300" }] : [],
    });
    const store = usePlayerStore.getState;
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => store().controlledBy || store().play()],
      ["pause", () => store().controlledBy || store().pause()],
      ["nexttrack", () => store().controlledBy || store().next()],
      ["previoustrack", () => store().controlledBy || store().prev(audioRef.current?.currentTime)],
      ["seekto", (d) => store().controlledBy || (d.seekTime !== undefined && store().seek(d.seekTime))],
    ];
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Some browsers don't support every action.
      }
    }
  }, [track]);

  useEffect(() => {
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
  }, [isPlaying]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    const current = usePlayerStore.getState();
    const playing = selectCurrentTrack(current);
    if (!audio || !playing) return;
    const state = listenedRef.current;
    const delta = audio.currentTime - state.lastTime;
    state.lastTime = audio.currentTime;
    // Count only real listening, not jumps from seeking.
    if (delta > 0 && delta < 2) state.seconds += delta;
    if (!state.recorded && state.seconds >= HISTORY_AFTER_SEC) {
      state.recorded = true;
      void recordPlay(toTrackRef(playing)).catch(() => undefined);
    }
  };

  return (
    <audio
      ref={audioRef}
      crossOrigin="anonymous"
      preload="metadata"
      onEnded={() => usePlayerStore.getState().handleEnded()}
      onError={() => {
        if (audioRef.current?.getAttribute("src")) usePlayerStore.getState().handleError();
      }}
      onPlaying={() => usePlayerStore.getState().handlePlaying()}
      onPlay={() => usePlayerStore.getState().setPlayingFromElement(true)}
      onPause={() => {
        if (!audioRef.current?.ended) usePlayerStore.getState().setPlayingFromElement(false);
      }}
      onTimeUpdate={handleTimeUpdate}
      onSeeked={() => {
        if (audioRef.current) listenedRef.current.lastTime = audioRef.current.currentTime;
      }}
    />
  );
}
