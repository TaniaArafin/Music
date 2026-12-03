import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Hero } from "@/components/layout/Hero";
import { CatalogUnavailableError, getArtist } from "@/features/catalog/jamendo";
import { TrackList } from "@/features/catalog/components/TrackList";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import { AlbumCard, CardGrid } from "@/features/catalog/components/Cards";
import { CatalogUnavailable, SectionHeading, TrackListSkeleton } from "@/features/catalog/components/CatalogStates";
import { PlayAllButton } from "@/features/catalog/components/PlayAllButton";

async function Artist({ params }: { params: PageProps<"/artist/[id]">["params"] }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  let data: Awaited<ReturnType<typeof getArtist>>;
  try {
    data = await getArtist(id);
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return <CatalogUnavailable />;
    throw error;
  }
  if (!data) notFound();
  const { artist, tracks, albums } = data;

  return (
    <>
      <section className="flex flex-col items-center gap-6 rounded-3xl bg-white p-6 shadow-xl md:flex-row md:items-end md:p-8">
        <CoverImage src={artist.imageUrl} alt={artist.name} size={200} className="rounded-full shadow-lg" />
        <div className="text-center md:text-left">
          <p className="text-sm font-semibold uppercase tracking-widest text-blossom-600">Artist</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-eggplant-950 md:text-5xl">{artist.name}</h1>
          <div className="mt-4">
            <PlayAllButton tracks={tracks} />
          </div>
        </div>
      </section>
      <section>
        <SectionHeading>Popular songs</SectionHeading>
        <TrackList tracks={tracks} />
      </section>
      {albums.length > 0 && (
        <section>
          <SectionHeading>Albums</SectionHeading>
          <CardGrid>{albums.map((a) => <AlbumCard key={a.id} album={a} />)}</CardGrid>
        </section>
      )}
    </>
  );
}

export default function ArtistPage(props: PageProps<"/artist/[id]">) {
  return (
    <main>
      <Hero />
      <div className="mx-auto -mt-24 mb-16 max-w-6xl space-y-10 px-4">
        <Suspense fallback={<TrackListSkeleton rows={8} />}>
          <Artist params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}
