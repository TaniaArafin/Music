import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Hero } from "@/components/layout/Hero";
import { CatalogUnavailableError, getAlbum } from "@/features/catalog/jamendo";
import { TrackList } from "@/features/catalog/components/TrackList";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import { CatalogUnavailable, TrackListSkeleton } from "@/features/catalog/components/CatalogStates";
import { PlayAllButton } from "@/features/catalog/components/PlayAllButton";

async function Album({ params }: { params: PageProps<"/album/[id]">["params"] }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  let data: Awaited<ReturnType<typeof getAlbum>>;
  try {
    data = await getAlbum(id);
  } catch (error) {
    if (error instanceof CatalogUnavailableError) return <CatalogUnavailable />;
    throw error;
  }
  if (!data) notFound();
  const { album, tracks } = data;

  return (
    <>
      <section className="flex flex-col items-center gap-6 rounded-3xl bg-white p-6 shadow-xl md:flex-row md:items-end md:p-8">
        <CoverImage src={album.coverUrl} alt={`${album.name} cover`} size={220} className="rounded-2xl shadow-lg" />
        <div className="text-center md:text-left">
          <p className="text-sm font-semibold uppercase tracking-widest text-blossom-600">Album</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-eggplant-950 md:text-4xl">{album.name}</h1>
          <p className="mt-2 text-eggplant-700">
            <Link href={`/artist/${album.artistId}`} className="font-semibold hover:text-blossom-600">
              {album.artistName}
            </Link>
            {album.releaseDate && ` · ${album.releaseDate.slice(0, 4)}`} · {tracks.length} songs
          </p>
          <div className="mt-4">
            <PlayAllButton tracks={tracks} />
          </div>
        </div>
      </section>
      <TrackList tracks={tracks} showCover={false} />
    </>
  );
}

export default function AlbumPage(props: PageProps<"/album/[id]">) {
  return (
    <main>
      <Hero />
      <div className="mx-auto -mt-24 mb-16 max-w-5xl space-y-8 px-4">
        <Suspense fallback={<TrackListSkeleton rows={8} />}>
          <Album params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}
