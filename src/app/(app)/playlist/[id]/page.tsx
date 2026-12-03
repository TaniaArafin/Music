import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { Hero } from "@/components/layout/Hero";
import { TrackList } from "@/features/catalog/components/TrackList";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import { TrackListSkeleton } from "@/features/catalog/components/CatalogStates";
import { PlayAllButton } from "@/features/catalog/components/PlayAllButton";
import { idSchema } from "@/features/library/schemas";
import { getPlaylistForViewer } from "@/features/library/queries";
import { PlaylistEditor } from "@/features/library/components/PlaylistEditor";
import { PlaylistSettings } from "@/features/library/components/PlaylistSettings";

export const metadata: Metadata = { title: "Playlist" };

// Reads params and the session, so it renders inside the page's <Suspense> boundary.
async function Playlist({ params }: { params: PageProps<"/playlist/[id]">["params"] }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const session = await auth();
  // Private playlists 404 for everyone but the owner.
  const playlist = await getPlaylistForViewer(id, session?.user?.id ?? null);
  if (!playlist) notFound();

  const count = playlist.tracks.length;

  return (
    <>
      <section className="flex flex-col items-center gap-6 rounded-3xl bg-white p-6 shadow-xl md:flex-row md:items-end md:p-8">
        <CoverImage src={playlist.coverUrl} alt="" size={220} className="rounded-2xl shadow-lg" />
        <div className="min-w-0 text-center md:text-left">
          <p className="text-sm font-semibold uppercase tracking-widest text-blossom-600">
            {playlist.isPublic ? "Public playlist" : "Private playlist"}
          </p>
          <h1 className="mt-1 break-words font-serif text-3xl font-bold text-eggplant-950 md:text-4xl">{playlist.name}</h1>
          {playlist.description && <p className="mt-2 whitespace-pre-line text-eggplant-700">{playlist.description}</p>}
          <p className="mt-2 text-eggplant-700">
            {playlist.isOwner ? "By you" : `By ${playlist.ownerName ?? "a listener"}`} · {count} {count === 1 ? "song" : "songs"}
          </p>
          <div className="mt-4">
            <PlayAllButton tracks={playlist.tracks} />
          </div>
        </div>
      </section>

      {playlist.isOwner ? (
        <>
          <PlaylistSettings
            playlist={{ id: playlist.id, name: playlist.name, description: playlist.description, isPublic: playlist.isPublic }}
          />
          <PlaylistEditor playlistId={playlist.id} entries={playlist.entries} likedIds={playlist.likedIds} />
        </>
      ) : (
        <TrackList tracks={playlist.tracks} likedIds={playlist.likedIds} emptyMessage="This playlist is empty." />
      )}
    </>
  );
}

export default function PlaylistPage(props: PageProps<"/playlist/[id]">) {
  return (
    <main>
      <Hero />
      <div className="mx-auto -mt-24 mb-16 max-w-5xl space-y-8 px-4">
        <Suspense fallback={<TrackListSkeleton rows={8} />}>
          <Playlist params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}
