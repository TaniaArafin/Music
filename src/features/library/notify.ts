import { usePlayerStore } from "@/features/player/store";

/** Shows a short message in the player bar's toast (the same one "Added to queue" uses). */
export function notify(message: string) {
  usePlayerStore.setState({ notice: { message, nonce: Date.now() + Math.random() } });
}
