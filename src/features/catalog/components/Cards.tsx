import Link from "next/link";
import type { AlbumDTO, ArtistDTO } from "../types";
import { CoverImage } from "./CoverImage";

export function AlbumCard({ album }: { album: AlbumDTO }) {
  return (
    <Link href={`/album/${album.id}`} className="group block rounded-2xl bg-white p-3 shadow-sm ring-1 ring-eggplant-100 transition hover:-translate-y-0.5 hover:shadow-md">
      <CoverImage src={album.coverUrl} alt="" size={300} className="aspect-square h-auto w-full rounded-xl" />
      <p className="mt-3 truncate font-semibold text-eggplant-950 group-hover:text-blossom-700">{album.name}</p>
      <p className="truncate text-sm text-eggplant-700">{album.artistName}</p>
    </Link>
  );
}

export function ArtistCard({ artist }: { artist: ArtistDTO }) {
  return (
    <Link href={`/artist/${artist.id}`} className="group block text-center">
      <CoverImage src={artist.imageUrl} alt="" size={300} className="mx-auto aspect-square h-auto w-full rounded-full shadow-sm" />
      <p className="mt-3 truncate font-semibold text-eggplant-950 group-hover:text-blossom-700">{artist.name}</p>
    </Link>
  );
}

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{children}</div>;
}
