"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toTrackRef, type TrackDTO } from "@/features/catalog/types";
import { toggleLike } from "../likes";
import { useLikesStore } from "../likes-store";
import { SIGN_IN_REQUIRED } from "../schemas";
import { notify } from "../notify";

type LikeButtonProps = {
  track: TrackDTO;
  /** The liked state the page already knows (server-rendered). Newer client knowledge wins. */
  initialLiked?: boolean;
};

export function LikeButton({ track, initialLiked }: LikeButtonProps) {
  const router = useRouter();
  const known = useLikesStore((s) => s.liked[track.id]);
  const signedIn = useLikesStore((s) => s.signedIn);
  const liked = known ?? initialLiked ?? false;
  // Shows the new state immediately; React drops it again if the action fails.
  const [shownLiked, setShownLiked] = useOptimistic(liked);
  const [, startTransition] = useTransition();

  function handleClick() {
    if (signedIn === false) {
      router.push("/login");
      return;
    }
    const next = !shownLiked;
    startTransition(async () => {
      setShownLiked(next);
      const result = await toggleLike(toTrackRef(track), next);
      if (result.ok) {
        useLikesStore.getState().setLiked(track.id, result.data.liked);
      } else if (result.error === SIGN_IN_REQUIRED) {
        router.push("/login");
      } else {
        notify(result.error);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={shownLiked}
      aria-label={shownLiked ? `Remove ${track.title} from liked songs` : `Like ${track.title}`}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-blossom-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blossom-400 ${
        shownLiked ? "text-blossom-600" : "text-eggplant-300 hover:text-blossom-600"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill={shownLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
      </svg>
    </button>
  );
}
