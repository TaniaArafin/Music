"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getAudioElement } from "./audio-element";
import { usePlayerStore } from "./store";


function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return target.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** Returns what a key press should do, or null to let the browser handle it. Pure, for testing. */
export function shortcutFor(e: Pick<KeyboardEvent, "key" | "code" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">) {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  if (e.code === "Space" || e.key === " ") return "toggle";
  if (e.key === "/") return "search";
  if (e.key === "ArrowRight") return e.shiftKey ? "next" : "forward";
  if (e.key === "ArrowLeft") return e.shiftKey ? "prev" : "back";
  if (e.key === "ArrowUp" && !e.shiftKey) return "volumeUp";
  if (e.key === "ArrowDown" && !e.shiftKey) return "volumeDown";
  return null;
}

export function KeyboardShortcuts() {
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      // Buttons and links already use Space and the arrows themselves.
      const onControl = e.target instanceof HTMLElement && e.target.closest("button, a, [role='menu']");
      const action = shortcutFor(e);
      if (!action) return;
      if (action === "search") {
        e.preventDefault();
        router.push("/search");
        return;
      }
      if (onControl && (action === "toggle" || action === "volumeUp" || action === "volumeDown")) return;

      const store = usePlayerStore.getState();
      if (store.currentIndex < 0) return;
      const audio = getAudioElement();
      const locked = store.controlledBy !== null;

      e.preventDefault();
      switch (action) {
        case "toggle":
          if (!locked) store.toggle();
          break;
        case "next":
          if (!locked) store.next();
          break;
        case "prev":
          if (!locked) store.prev(audio?.currentTime ?? 0);
          break;
        case "forward":
          if (!locked && audio) store.seek(Math.min(audio.currentTime + 5, audio.duration || audio.currentTime));
          break;
        case "back":
          if (!locked && audio) store.seek(audio.currentTime - 5);
          break;
        case "volumeUp":
          store.setVolume(store.volume + 0.1);
          break;
        case "volumeDown":
          store.setVolume(store.volume - 0.1);
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
