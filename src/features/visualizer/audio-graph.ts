// Web Audio graph for the visualizer:
//   <audio> -> MediaElementAudioSourceNode -> AnalyserNode -> destination
//
// Rules that keep playback from ever going silent because of the visualizer:
// 1. Nothing is created until a visualizer asks for data (requestAnalyser).
// 2. The AudioContext is only created on a real 'play' of the element (or when the element is
//    already playing), which follows a user gesture, so the browser lets it start.
// 3. The element is routed into the graph ONLY once the context is 'running'. Until then the
//    element plays through its normal output, untouched. A suspended context never owns it.
// 4. createMediaElementSource is called at most once per element. The graph is kept in a
//    registry on globalThis so even a hot-reloaded copy of this module reuses it.
// 5. Once routed, the context is resumed on every play/playing event, whenever it changes to
//    'suspended' or 'interrupted' while audio is playing, and on the next user gesture.

import { getAudioElement, onAudioElement } from "@/features/player/audio-element";

type Entry = {
  context: AudioContext;
  analyser: AnalyserNode | null;
  wired: boolean;
};

type Registry = WeakMap<HTMLMediaElement, Entry>;

const REGISTRY_KEY = Symbol.for("music.io.visualizer.audioGraph");
const store = globalThis as unknown as Record<symbol, Registry | undefined>;
const registry: Registry = (store[REGISTRY_KEY] ??= new WeakMap());

const FFT_SIZE = 2048;
const SMOOTHING = 0.8;
const GESTURE_EVENTS = ["pointerdown", "keydown", "touchend"] as const;

let demand = 0;
let started = false;
let watched: HTMLAudioElement | null = null;
let gestureListening = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

type AudioContextCtor = new () => AudioContext;

function getContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function isRunning(context: AudioContext) {
  return context.state === "running";
}

/** Route the element through the analyser. Only ever called while the context is running. */
function wire(audio: HTMLAudioElement, entry: Entry) {
  if (entry.wired || !isRunning(entry.context)) return;
  try {
    const analyser = entry.context.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    analyser.smoothingTimeConstant = SMOOTHING;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -10;
    // createMediaElementSource throws if this element already has a source; mark it wired
    // first so we never try a second time, whatever happens next.
    entry.wired = true;
    const source = entry.context.createMediaElementSource(audio);
    source.connect(analyser);
    analyser.connect(entry.context.destination);
    entry.analyser = analyser;
  } catch {
    // If the element couldn't be routed it keeps playing through its normal output.
  }
  notify();
}

function onGesture() {
  const audio = watched;
  const entry = audio ? registry.get(audio) : undefined;
  if (!audio || !entry) return stopGestureListening();
  resume(audio, entry);
}

function startGestureListening() {
  if (gestureListening || typeof document === "undefined") return;
  gestureListening = true;
  for (const type of GESTURE_EVENTS) document.addEventListener(type, onGesture, { capture: true, passive: true });
}

function stopGestureListening() {
  if (!gestureListening) return;
  gestureListening = false;
  for (const type of GESTURE_EVENTS) document.removeEventListener(type, onGesture, { capture: true });
}

function resume(audio: HTMLAudioElement, entry: Entry) {
  const { context } = entry;
  if (isRunning(context)) {
    stopGestureListening();
    wire(audio, entry);
    return;
  }
  if ((context.state as string) === "closed") return;
  // Not allowed to start yet (or interrupted): retry on the next user gesture as well.
  startGestureListening();
  context
    .resume()
    .then(() => {
      if (isRunning(context)) {
        stopGestureListening();
        wire(audio, entry);
      }
    })
    .catch(() => undefined);
}

function getOrCreateEntry(audio: HTMLAudioElement): Entry | null {
  const existing = registry.get(audio);
  if (existing) return existing;
  const Ctor = getContextCtor();
  if (!Ctor) return null;
  let context: AudioContext;
  try {
    context = new Ctor();
  } catch {
    return null;
  }
  const entry: Entry = { context, analyser: null, wired: false };
  registry.set(audio, entry);
  context.addEventListener("statechange", () => {
    notify();
    // Safari uses 'interrupted' (calls, other apps); others may suspend. Bring it back while
    // the song is meant to be playing, because a routed element is silent until we do.
    if (!isRunning(context) && watched === audio && !audio.paused) resume(audio, entry);
  });
  return entry;
}

function playFor(audio: HTMLAudioElement) {
  const entry = registry.get(audio);
  if (entry) {
    // Already set up: resume on EVERY play so a routed element never plays into a stopped graph.
    resume(audio, entry);
    return;
  }
  // First real play: only build the graph if a visualizer actually wants data.
  if (demand === 0) return;
  const created = getOrCreateEntry(audio);
  if (created) resume(audio, created);
}

function handlePlay(event: Event) {
  if (event.currentTarget instanceof HTMLMediaElement) playFor(event.currentTarget as HTMLAudioElement);
}

function watch(audio: HTMLAudioElement | null) {
  if (audio === watched) return;
  if (watched) {
    // A routed element must keep resuming its context, so only detach unrouted ones.
    const old = registry.get(watched);
    if (!old?.wired) {
      watched.removeEventListener("play", handlePlay);
      watched.removeEventListener("playing", handlePlay);
    }
  }
  watched = audio;
  if (audio) {
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("playing", handlePlay);
    if (!audio.paused && demand > 0) playFor(audio);
  }
  notify();
}

/**
 * Ask for analyser data. Returns a release function. The graph is built lazily on the next
 * play (or right away if audio is already playing). Releasing never tears the graph down,
 * because a media element can't be un-routed.
 */
export function requestAnalyser(): () => void {
  demand++;
  if (!started) {
    started = true;
    onAudioElement(watch);
    watch(getAudioElement());
  } else if (watched && !watched.paused) {
    playFor(watched);
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    demand = Math.max(0, demand - 1);
  };
}

/** The analyser once audio is routed through it and the context is running, else null. */
export function getAnalyser(): AnalyserNode | null {
  if (!watched) return null;
  const entry = registry.get(watched);
  if (!entry?.analyser || !isRunning(entry.context)) return null;
  return entry.analyser;
}

export function subscribeAnalyser(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
