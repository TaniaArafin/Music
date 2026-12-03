import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { PageShell } from "@/components/layout/PageShell";
import { buttonClass } from "@/components/ui/Button";
import { TrackList } from "@/features/catalog/components/TrackList";
import { CardGrid } from "@/features/catalog/components/Cards";
import { PlayAllButton } from "@/features/catalog/components/PlayAllButton";
import { CardGridSkeleton, SectionHeading, TrackListSkeleton } from "@/features/catalog/components/CatalogStates";
import { getLibrary } from "@/features/library/queries";
import { PlaylistCard } from "@/features/library/components/PlaylistCard";
import { CreatePlaylistForm } from "@/features/library/components/CreatePlaylistForm";
import { UploadsList } from "@/features/uploads/components/UploadsList";

export const metadata: Metadata = { title: "Your Library" };

// Reads the session, so it renders inside the page's <Suspense> boundary.
async function LibraryContent() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { likedTracks, playlists, recent, uploads } = await getLibrary(session.user.id);
  const likedIds = likedTracks.map((t) => t.id);

  return (
    <>
      {/* A white card first, because the top of the content overlaps the curved eggplant header. */}
      <section className="flex flex-col items-center justify-between gap-4 rounded-3xl bg-white p-6 text-center shadow-xl md:flex-row md:p-8 md:text-left">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-eggplant-950">Welcome back, {session.user.name ?? "listener"}</h2>
          <p className="mt-1 text-eggplant-700">
            {likedTracks.length} liked {likedTracks.length === 1 ? "song" : "songs"} · {playlists.length}{" "}
            {playlists.length === 1 ? "playlist" : "playlists"} · {uploads.tracks.length} {uploads.tracks.length === 1 ? "upload" : "uploads"}
          </p>
        </div>
        <PlayAllButton tracks={likedTracks} label="Play liked songs" />
      </section>

      <section aria-labelledby="liked-heading">
        <h2 id="liked-heading" className="mb-4 font-serif text-2xl font-semibold text-eggplant-950">
          Liked songs
        </h2>
        <TrackList tracks={likedTracks} likedIds={likedIds} emptyMessage="Songs you like will show up here. Tap the heart on any song." />
      </section>

      <section aria-labelledby="playlists-heading" className="space-y-4">
        <h2 id="playlists-heading" className="font-serif text-2xl font-semibold text-eggplant-950">
          Your playlists
        </h2>
        <CreatePlaylistForm />
        {playlists.length > 0 ? (
          <CardGrid>
            {playlists.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </CardGrid>
        ) : (
          <p className="text-eggplant-700">No playlists yet. Create one above, or use “Add to playlist” in any song’s “…” menu.</p>
        )}
      </section>

      <section>
        <SectionHeading>Recently played</SectionHeading>
        <TrackList tracks={recent.tracks} likedIds={recent.likedIds} emptyMessage="Songs you listen to will show up here." />
      </section>

      <section aria-labelledby="uploads-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 id="uploads-heading" className="font-serif text-2xl font-semibold text-eggplant-950">
            Your uploads
          </h2>
          <Link href="/upload" className={buttonClass("primary", "py-2")}>
            Upload a song
          </Link>
        </div>
        <UploadsList tracks={uploads.tracks} likedIds={uploads.likedIds} />
      </section>
    </>
  );
}

function LibrarySkeleton() {
  return (
    <>
      <TrackListSkeleton />
      <CardGridSkeleton />
      <TrackListSkeleton rows={4} />
    </>
  );
}

export default function LibraryPage() {
  return (
    <PageShell title={<>Your <span className="text-blossom-300">Library</span></>} subtitle="Liked songs, playlists, history and uploads">
      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryContent />
      </Suspense>
    </PageShell>
  );
}
