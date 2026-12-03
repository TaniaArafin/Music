// The single <audio> element lives in AudioEngine. Other code (current-time hook, visualizer,
// rooms) reaches it through this tiny registry instead of creating its own.

type Listener = (audio: HTMLAudioElement | null) => void;

let element: HTMLAudioElement | null = null;
const listeners = new Set<Listener>();

export function setAudioElement(audio: HTMLAudioElement | null) {
  element = audio;
  listeners.forEach((listener) => listener(audio));
}

export function getAudioElement(): HTMLAudioElement | null {
  return element;
}

export function onAudioElement(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
