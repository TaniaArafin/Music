import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";
import { NowPlaying } from "@/features/visualizer/NowPlaying";

export const metadata: Metadata = { title: "Now Playing" };

// Everything on this page comes from client-side player state.
export default function NowPlayingPage() {
  return (
    <PageShell title={<>Now <span className="text-blossom-300">Playing</span></>} subtitle="Watch the music move">
      <NowPlaying />
    </PageShell>
  );
}
