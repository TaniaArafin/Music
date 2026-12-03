import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/layout/Hero";
import { SearchBar } from "@/components/layout/SearchBar";
import { searchAlbums, searchArtists, searchTracks } from "@/features/catalog/jamendo";
import { safeCatalog } from "@/features/catalog/safe";
import { TrackList } from "@/features/catalog/components/TrackList";
import { AlbumCard, ArtistCard, CardGrid } from "@/features/catalog/components/Cards";
import { CatalogUnavailable, SectionHeading, TrackListSkeleton } from "@/features/catalog/components/CatalogStates";
import { LiveSearch } from "./LiveSearch";

export const metadata: Metadata = { title: "Search" };

async function readQuery(searchParams: PageProps<"/search">["searchParams"]) {
  const { q } = await searchParams;
  return typeof q === "string" ? q.trim().slice(0, 100) : "";
}

async function SearchInput({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  return <LiveSearch defaultValue={await readQuery(searchParams)} />;
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const query = await readQuery(searchParams);
  if (!query) return <p className="rounded-2xl bg-white p-8 text-center text-eggplant-700 shadow-sm">Type a song, artist or album.</p>;

  const [tracks, albums, artists] = await Promise.all([
    safeCatalog(() => searchTracks(query)),
    safeCatalog(() => searchAlbums(query)),
    safeCatalog(() => searchArtists(query)),
  ]);
  if (!tracks) return <CatalogUnavailable />;

  return (
    <>
      <section>
        <SectionHeading>Songs</SectionHeading>
        <TrackList tracks={tracks} emptyMessage={`No songs found for “${query}”.`} />
      </section>
      {artists && artists.length > 0 && (
        <section>
          <SectionHeading>Artists</SectionHeading>
          <CardGrid>{artists.map((a) => <ArtistCard key={a.id} artist={a} />)}</CardGrid>
        </section>
      )}
      {albums && albums.length > 0 && (
        <section>
          <SectionHeading>Albums</SectionHeading>
          <CardGrid>{albums.map((a) => <AlbumCard key={a.id} album={a} />)}</CardGrid>
        </section>
      )}
    </>
  );
}

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <main>
      <Hero>
        <Suspense fallback={<SearchBar />}>
          <SearchInput searchParams={props.searchParams} />
        </Suspense>
      </Hero>
      <div className="mx-auto -mt-16 mb-16 max-w-6xl space-y-12 px-4">
        <Suspense fallback={<TrackListSkeleton />}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
