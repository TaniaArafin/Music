"use client";

import { formatDuration } from "@/features/catalog/types";
import { usePlayerStore } from "./store";

export function QueuePanel({ onClose }: { onClose: () => void }) {
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const jumpTo = usePlayerStore((s) => s.jumpTo);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const locked = usePlayerStore((s) => s.controlledBy !== null);

  return (
    <section
      aria-label="Queue"
      className="fixed bottom-24 right-4 z-50 flex max-h-[60vh] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-eggplant-200"
    >
      <header className="flex items-center justify-between border-b border-eggplant-100 px-4 py-3">
        <h2 className="font-semibold text-eggplant-950">Up next</h2>
        <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm text-eggplant-700 hover:bg-eggplant-50">
          Close
        </button>
      </header>
      <ol className="overflow-y-auto p-2">
        {queue.map((track, index) => (
          <li
            key={`${track.id}-${index}`}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 ${index === currentIndex ? "bg-blossom-50" : "hover:bg-eggplant-50"}`}
          >
            <button
              type="button"
              disabled={locked}
              onClick={() => jumpTo(index)}
              className="min-w-0 flex-1 text-left disabled:cursor-default"
              aria-current={index === currentIndex ? "true" : undefined}
            >
              <span className={`block truncate text-sm font-medium ${index === currentIndex ? "text-blossom-700" : "text-eggplant-900"}`}>
                {track.title}
              </span>
              <span className="block truncate text-xs text-eggplant-700">{track.artistName}</span>
            </button>
            <span className="text-xs tabular-nums text-eggplant-700">{formatDuration(track.durationSec)}</span>
            {index !== currentIndex && !locked && (
              <button
                type="button"
                onClick={() => removeFromQueue(index)}
                className="rounded-full px-2 text-eggplant-700 hover:text-blossom-600"
                aria-label={`Remove ${track.title} from the queue`}
              >
                ×
              </button>
            )}
          </li>
        ))}
        {queue.length === 0 && <li className="px-3 py-6 text-center text-sm text-eggplant-700">The queue is empty.</li>}
      </ol>
    </section>
  );
}
