import Link from "next/link";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import type { PlaylistCardData } from "../queries";

export function PlaylistCard({ playlist }: { playlist: PlaylistCardData }) {
  return (
    <Link
      href={`/playlist/${playlist.id}`}
      className="group block rounded-2xl bg-white p-3 shadow-sm ring-1 ring-eggplant-100 transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <CoverImage src={playlist.coverUrl} alt="" size={300} className="aspect-square h-auto w-full rounded-xl" />
      <p className="mt-3 truncate font-semibold text-eggplant-950 group-hover:text-blossom-700">{playlist.name}</p>
      <p className="truncate text-sm text-eggplant-700">
        {playlist.trackCount} {playlist.trackCount === 1 ? "song" : "songs"} · {playlist.isPublic ? "Public" : "Private"}
      </p>
    </Link>
  );
}
