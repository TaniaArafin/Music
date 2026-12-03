"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDuration } from "@/features/catalog/types";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import { MiniVisualizer } from "@/features/visualizer/MiniVisualizer";
import { NextIcon, PauseIcon, PlayIcon, PrevIcon, QueueIcon, RepeatIcon, ShuffleIcon, VolumeIcon } from "./icons";
import { QueuePanel } from "./QueuePanel";
import { getAudioElement } from "./audio-element";
import { selectCurrentTrack, usePlayerStore } from "./store";
import { useCurrentTime, useDuration } from "./useCurrentTime";

const iconButton =
  "inline-flex h-10 w-10 items-center justify-center rounded-full text-eggplant-100 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-300 disabled:cursor-not-allowed disabled:opacity-40";

function SeekBar({ disabled }: { disabled: boolean }) {
  const currentTime = useCurrentTime();
  const duration = useDuration();
  const seek = usePlayerStore((s) => s.seek);
  return (
    <div className="flex w-full items-center gap-2 text-xs tabular-nums text-eggplant-200">
      <span className="w-10 text-right">{formatDuration(currentTime)}</span>
      <input
        type="range"
        min={0}
        max={duration || 0}
        step={1}
        value={Math.min(currentTime, duration || 0)}
        onChange={(e) => seek(Number(e.target.value))}
        disabled={disabled || !duration}
        aria-label="Seek"
        aria-valuetext={`${formatDuration(currentTime)} of ${formatDuration(duration)}`}
        className="h-1 flex-1 cursor-pointer accent-blossom-400"
      />
      <span className="w-10">{formatDuration(duration)}</span>
    </div>
  );
}

function Toast() {
  const notice = usePlayerStore((s) => s.notice);
  const [dismissed, setDismissed] = useState<number | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setDismissed(notice.nonce), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!notice || dismissed === notice.nonce) return null;
  return (
    <div role="status" className="fixed bottom-28 left-1/2 z-50 -translate-x-1/2 rounded-full bg-eggplant-950 px-5 py-2 text-sm text-white shadow-lg">
      {notice.message}
    </div>
  );
}

export function PlayerBar() {
  const track = usePlayerStore(selectCurrentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const volume = usePlayerStore((s) => s.volume);
  const locked = usePlayerStore((s) => s.controlledBy !== null);
  const { toggle, next, prev, toggleShuffle, cycleRepeat, setVolume } = usePlayerStore.getState();
  const [queueOpen, setQueueOpen] = useState(false);

  if (!track) return <Toast />;

  const repeatLabel = { off: "Repeat is off", all: "Repeating the queue", one: "Repeating this song" }[repeat];

  return (
    <>
      <Toast />
      {queueOpen && <QueuePanel onClose={() => setQueueOpen(false)} />}
      <div className="h-24" aria-hidden="true" />
      <section
        aria-label="Player"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-eggplant-950/95 px-3 py-2 text-white backdrop-blur md:px-6"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_2fr_1fr]">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/now-playing" tabIndex={-1} aria-hidden="true" className="shrink-0 rounded-lg">
              <CoverImage src={track.coverUrl} alt="" size={56} className="rounded-lg" />
            </Link>
            <div className="min-w-0">
              <Link
                href="/now-playing"
                aria-label={`${track.title}, open Now Playing`}
                className="block truncate font-semibold hover:text-blossom-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-300"
              >
                {track.title}
              </Link>
              {track.artistId && track.source === "JAMENDO" ? (
                <Link href={`/artist/${track.artistId}`} className="block truncate text-sm text-eggplant-300 hover:text-blossom-300">
                  {track.artistName}
                </Link>
              ) : (
                <p className="truncate text-sm text-eggplant-300">{track.artistName}</p>
              )}
            </div>
            <MiniVisualizer />
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-1">
              <button type="button" className={`${iconButton} hidden sm:inline-flex ${shuffle ? "text-blossom-300" : ""}`} onClick={toggleShuffle} disabled={locked} aria-pressed={shuffle} aria-label="Shuffle">
                <ShuffleIcon />
              </button>
              <button type="button" className={iconButton} onClick={() => prev(getAudioElement()?.currentTime ?? 0)} disabled={locked} aria-label="Previous song">
                <PrevIcon />
              </button>
              <button
                type="button"
                onClick={toggle}
                disabled={locked}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-blossom-600 text-white shadow-lg transition hover:bg-blossom-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blossom-300 disabled:opacity-50"
              >
                {isPlaying ? <PauseIcon className="h-6 w-6" /> : <PlayIcon className="h-6 w-6" />}
              </button>
              <button type="button" className={iconButton} onClick={next} disabled={locked} aria-label="Next song">
                <NextIcon />
              </button>
              <button type="button" className={`${iconButton} relative hidden sm:inline-flex ${repeat !== "off" ? "text-blossom-300" : ""}`} onClick={cycleRepeat} disabled={locked} aria-label={repeatLabel}>
                <RepeatIcon />
                {repeat === "one" && <span className="absolute right-1.5 top-1.5 text-[10px] font-bold">1</span>}
              </button>
            </div>
            <div className="hidden w-full md:block">
              <SeekBar disabled={locked} />
            </div>
          </div>

          <div className="hidden items-center justify-end gap-2 md:flex">
            {locked && <span className="rounded-full bg-viola-600 px-3 py-1 text-xs">Room is in control</span>}
            <VolumeIcon className="h-5 w-5 text-eggplant-300" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="h-1 w-24 cursor-pointer accent-blossom-400"
            />
            <button type="button" className={iconButton} onClick={() => setQueueOpen((v) => !v)} aria-expanded={queueOpen} aria-label="Queue">
              <QueueIcon />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
