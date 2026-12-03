import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { getPopularAlbums, getPopularArtists, getPopularTracks, getTracksByTag } from "@/features/catalog/jamendo";
import { safeCatalog } from "@/features/catalog/safe";
import { TrackList } from "@/features/catalog/components/TrackList";
import { AlbumCard, ArtistCard, CardGrid } from "@/features/catalog/components/Cards";
import {
  CardGridSkeleton,
  CatalogUnavailable,
  SectionHeading,
  TrackListSkeleton,
} from "@/features/catalog/components/CatalogStates";

export const metadata: Metadata = { title: "Browse" };

const MOODS = ["chill", "lofi", "electronic", "rock", "jazz", "acoustic", "piano", "hiphop"] as const;

async function Tracks({ searchParams }: { searchParams: PageProps<"/browse">["searchParams"] }) {
  const { mood } = await searchParams;
  const activeMood = typeof mood === "string" && (MOODS as readonly string[]).includes(mood) ? mood : null;
  const tracks = await safeCatalog(() => (activeMood ? getTracksByTag(activeMood) : getPopularTracks()));

  return (
    <section>
      <nav aria-label="Moods" className="mb-6 flex flex-wrap gap-2">
        <Link
          href="/browse"
          aria-current={!activeMood ? "page" : undefined}
          className={`rounded-full px-4 py-2 text-sm font-medium shadow-sm ${!activeMood ? "bg-blossom-600 text-white" : "bg-white text-eggplant-700 hover:bg-blossom-50"}`}
        >
          Popular
        </Link>
        {MOODS.map((m) => (
          <Link
            key={m}
            href={`/browse?mood=${m}`}
            aria-current={activeMood === m ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-sm font-medium capitalize shadow-sm ${activeMood === m ? "bg-blossom-600 text-white" : "bg-white text-eggplant-700 hover:bg-blossom-50"}`}
          >
            {m === "hiphop" ? "Hip-hop" : m === "lofi" ? "Lo-fi" : m}
          </Link>
        ))}
      </nav>
      <SectionHeading>{activeMood ? `${activeMood === "lofi" ? "Lo-fi" : activeMood === "hiphop" ? "Hip-hop" : activeMood[0].toUpperCase() + activeMood.slice(1)} songs` : "Popular this week"}</SectionHeading>
      {tracks ? <TrackList tracks={tracks} /> : <CatalogUnavailable />}
    </section>
  );
}

async function Albums() {
  const albums = await safeCatalog(() => getPopularAlbums());
  if (!albums) return null;
  return (
    <section>
      <SectionHeading>Popular albums</SectionHeading>
      <CardGrid>
        {albums.map((album) => (
          <AlbumCard key={album.id} album={album} />
        ))}
      </CardGrid>
    </section>
  );
}

async function Artists() {
  const artists = await safeCatalog(() => getPopularArtists());
  if (!artists) return null;
  return (
    <section>
      <SectionHeading>Artists to know</SectionHeading>
      <CardGrid>
        {artists.map((artist) => (
          <ArtistCard key={artist.id} artist={artist} />
        ))}
      </CardGrid>
    </section>
  );
}

export default function BrowsePage(props: PageProps<"/browse">) {
  return (
    <PageShell title={<>Browse <span className="text-blossom-300">Music</span></>} subtitle="Free, full-length songs from independent artists">
      <Suspense fallback={<TrackListSkeleton />}>
        <Tracks searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={<CardGridSkeleton />}>
        <Albums />
      </Suspense>
      <Suspense fallback={<CardGridSkeleton />}>
        <Artists />
      </Suspense>
    </PageShell>
  );
}
