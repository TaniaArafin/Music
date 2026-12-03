import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrackDTO } from "@/features/catalog/types";

// The real action runs on the server; here it's a mock we control.
const toggleLike = vi.fn();
vi.mock("../likes", () => ({ toggleLike: (...args: unknown[]) => toggleLike(...args) }));

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { LikeButton } from "../components/LikeButton";
import { useLikesStore } from "../likes-store";
import { SIGN_IN_REQUIRED } from "../schemas";

const track: TrackDTO = {
  id: "j_42",
  source: "JAMENDO",
  externalId: "42",
  title: "Night Drive",
  artistName: "Viola",
  artistId: "7",
  albumName: null,
  albumId: null,
  durationSec: 200,
  audioUrl: "https://example.com/a.mp3",
  coverUrl: null,
};

/** A promise we resolve by hand, to look at the button while the action is still running. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

beforeEach(() => {
  toggleLike.mockReset();
  push.mockReset();
  useLikesStore.setState({ signedIn: null, liked: {} });
});

describe("LikeButton", () => {
  it("shows the like immediately, before the server answers", async () => {
    const pending = deferred<{ ok: true; data: { liked: boolean } }>();
    toggleLike.mockReturnValue(pending.promise);
    render(<LikeButton track={track} />);

    const button = screen.getByRole("button", { name: "Like Night Drive" });
    expect(button).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(button);
    expect(screen.getByRole("button", { name: "Remove Night Drive from liked songs" })).toHaveAttribute("aria-pressed", "true");
    expect(toggleLike).toHaveBeenCalledWith({ source: "JAMENDO", externalId: "42" }, true);

    await act(async () => pending.resolve({ ok: true, data: { liked: true } }));
    expect(screen.getByRole("button", { name: "Remove Night Drive from liked songs" })).toHaveAttribute("aria-pressed", "true");
  });

  it("unlikes a song that starts liked", async () => {
    toggleLike.mockResolvedValue({ ok: true, data: { liked: false } });
    render(<LikeButton track={track} initialLiked />);

    fireEvent.click(screen.getByRole("button", { name: "Remove Night Drive from liked songs" }));
    expect(toggleLike).toHaveBeenCalledWith({ source: "JAMENDO", externalId: "42" }, false);
    await waitFor(() => expect(screen.getByRole("button", { name: "Like Night Drive" })).toHaveAttribute("aria-pressed", "false"));
  });

  it("goes back to the old state when the action fails", async () => {
    toggleLike.mockResolvedValue({ ok: false, error: "Couldn’t update your liked songs." });
    render(<LikeButton track={track} />);

    fireEvent.click(screen.getByRole("button", { name: "Like Night Drive" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Like Night Drive" })).toHaveAttribute("aria-pressed", "false"));
    expect(push).not.toHaveBeenCalled();
  });

  it("sends signed-out users to the login page", async () => {
    toggleLike.mockResolvedValue({ ok: false, error: SIGN_IN_REQUIRED });
    render(<LikeButton track={track} />);

    fireEvent.click(screen.getByRole("button", { name: "Like Night Drive" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
  });

  it("skips the server when it already knows nobody is signed in", () => {
    useLikesStore.setState({ signedIn: false });
    render(<LikeButton track={track} />);

    fireEvent.click(screen.getByRole("button", { name: "Like Night Drive" }));
    expect(push).toHaveBeenCalledWith("/login");
    expect(toggleLike).not.toHaveBeenCalled();
  });
});
