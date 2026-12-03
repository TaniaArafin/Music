"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getAnalyser, requestAnalyser, subscribeAnalyser } from "./audio-graph";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia?.(REDUCED_MOTION);
  if (!query) return () => undefined;
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia?.(REDUCED_MOTION).matches ?? false,
    () => false,
  );
}

function subscribeVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

export function useDocumentVisible(): boolean {
  return useSyncExternalStore(
    subscribeVisibility,
    () => !document.hidden,
    () => true,
  );
}

/** The shared AnalyserNode, or null until audio is routed through it. `enabled` asks for it. */
export function useAnalyser(enabled: boolean): AnalyserNode | null {
  useEffect(() => (enabled ? requestAnalyser() : undefined), [enabled]);
  return useSyncExternalStore(subscribeAnalyser, getAnalyser, () => null);
}
