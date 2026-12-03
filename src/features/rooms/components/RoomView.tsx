"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/features/catalog/components/CoverImage";
import { usePlayerStore } from "@/features/player/store";
import { getRoomState } from "../actions";
import { measureClockOffset } from "../clock";
import { applyRoomState, pausePlayer, resyncAudio } from "../listener-player";
import type { PresenceEvent } from "../realtime/types";
import type { RoomMember, RoomStateMessage } from "../types";
import { useRoomConnection } from "../useRoomConnection";
import { HostController, HostQueuePicker } from "./HostController";
import { ShareRoom } from "./ShareRoom";

const RESYNC_EVERY_MS = 1000;

type Props = {
  code: string;
  hostId: string;
  hostName: string;
  me: { id: string; name: string };
  initialState: RoomStateMessage;
};

/** Newer state wins; messages can arrive out of order. */
const newer = (prev: RoomStateMessage, next: RoomStateMessage) => (next.at >= prev.at ? next : prev);

export function RoomView({ code, hostId, hostName, me, initialState }: Props) {
  const isHost = me.id === hostId;
  const [roomState, setRoomState] = useState(initialState);
  const [clockOffset, setClockOffset] = useState(0);
  const [joined, setJoined] = useState(false);
  const [hostError, setHostError] = useState<string | null>(null);

  const refetch = () => {
    void getRoomState(code)
      .then((result) => {
        if (result.ok) setRoomState((prev) => newer(prev, result.data));
      })
      .catch(() => undefined);
  };

  const { status, members, presenceLoaded } = useRoomConnection({
    code,
    myName: me.name,
    onState: (state) => setRoomState((prev) => newer(prev, state)),
    onReconnect: () => {
      void measureClockOffset().then(setClockOffset);
      refetch();
    },
    onPresence: (event: PresenceEvent) => {
      // The host came back: catch up from the saved state.
      if (!isHost && event.action === "enter" && event.clientId === hostId) refetch();
    },
  });

  const hostAway = !isHost && presenceLoaded && !members.some((m) => m.clientId === hostId);

  useEffect(() => {
    let cancelled = false;
    void measureClockOffset().then((offset) => {
      if (!cancelled) setClockOffset(offset);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Listeners: the room drives the player while they're joined.
  useEffect(() => {
    if (!joined) return;
    if (hostAway) {
      pausePlayer();
      return;
    }
    applyRoomState(roomState, Date.now() + clockOffset);
    if (!roomState.track) return;
    const timer = setInterval(() => resyncAudio(roomState, Date.now() + clockOffset), RESYNC_EVERY_MS);
    return () => clearInterval(timer);
  }, [joined, hostAway, roomState, clockOffset]);

  // Give the player back when the listener leaves the room or the page.
  useEffect(() => {
    if (!joined) return;
    return () => usePlayerStore.getState().setControlledBy(null);
  }, [joined]);

  const join = () => {
    usePlayerStore.getState().setControlledBy("room");
    // Start audio inside the click, so the browser's autoplay rules allow it.
    if (!hostAway) applyRoomState(roomState, Date.now() + clockOffset);
    setJoined(true);
  };

  const leave = () => {
    pausePlayer();
    setJoined(false);
  };

  return (
    <div className="space-y-6">
      <ConnectionBanner status={status} />
      {hostAway && (
        <div role="alert" className="rounded-2xl bg-amber-50 px-5 py-4 text-amber-900 ring-1 ring-amber-200">
          <p className="font-semibold">Host disconnected</p>
          <p className="text-sm">Playback is paused. It picks up again when {hostName} comes back.</p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <NowPlaying state={roomState} />

          {isHost ? (
            <section aria-labelledby="host-heading" className="rounded-3xl bg-white p-6 shadow-xl">
              <HostController code={code} initialState={initialState} onState={(s) => setRoomState((prev) => newer(prev, s))} onError={setHostError} />
              <h2 id="host-heading" className="font-serif text-xl font-semibold text-eggplant-950">
                You’re the host
              </h2>
              <p className="mt-1 text-sm text-eggplant-700">
                Use the player as usual. Play, pause, seeks and song changes are shared with everyone in the room.
              </p>
              {hostError && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  {hostError}
                </p>
              )}
              <h3 className="mb-2 mt-5 text-sm font-semibold uppercase tracking-widest text-blossom-600">Start from your queue</h3>
              <HostQueuePicker />
            </section>
          ) : (
            <section aria-labelledby="listen-heading" className="rounded-3xl bg-white p-6 shadow-xl">
              <h2 id="listen-heading" className="font-serif text-xl font-semibold text-eggplant-950">
                {joined ? "You’re listening along" : `Listen along with ${hostName}`}
              </h2>
              <p className="mt-1 text-sm text-eggplant-700">
                {joined
                  ? "The host controls playback, so your player controls are paused while you’re here."
                  : "Your player will follow the host. Click below to start the audio."}
              </p>
              <div className="mt-4">
                {joined ? (
                  <button
                    type="button"
                    onClick={leave}
                    className="rounded-full px-6 py-3 font-semibold text-eggplant-800 ring-1 ring-eggplant-200 transition hover:bg-eggplant-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blossom-200"
                  >
                    Stop listening
                  </button>
                ) : (
                  <Button type="button" onClick={join}>
                    Join and listen
                  </Button>
                )}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-6">
          <ShareRoom code={code} />
          <Listeners members={members} hostId={hostId} myId={me.id} loaded={presenceLoaded} />
        </div>
      </div>
    </div>
  );
}

function ConnectionBanner({ status }: { status: ReturnType<typeof useRoomConnection>["status"] }) {
  if (status === "reconnecting") {
    return (
      <p role="status" className="rounded-2xl bg-eggplant-50 px-5 py-3 text-sm font-medium text-eggplant-800 ring-1 ring-eggplant-200">
        Reconnecting…
      </p>
    );
  }
  if (status === "failed") {
    return (
      <p role="alert" className="rounded-2xl bg-red-50 px-5 py-3 text-sm font-medium text-red-800 ring-1 ring-red-200">
        Couldn’t connect to the room. Refresh the page to try again.
      </p>
    );
  }
  return null;
}

function NowPlaying({ state }: { state: RoomStateMessage }) {
  const track = state.track;
  return (
    <section aria-label="Now playing in the room" className="flex items-center gap-5 rounded-3xl bg-white p-6 shadow-xl">
      <CoverImage src={track?.coverUrl ?? null} alt={track ? `${track.title} cover` : ""} size={96} className="rounded-2xl shadow" />
      <div className="min-w-0">
        <p className="text-sm font-semibold uppercase tracking-widest text-blossom-600">
          {track ? (state.isPlaying ? "Now playing" : "Paused") : "Nothing playing yet"}
        </p>
        {track ? (
          <>
            <p className="mt-1 truncate font-serif text-2xl font-bold text-eggplant-950">{track.title}</p>
            <p className="truncate text-eggplant-700">{track.artistName}</p>
          </>
        ) : (
          <p className="mt-1 text-eggplant-700">The host hasn’t picked a song.</p>
        )}
      </div>
    </section>
  );
}

function Listeners({ members, hostId, myId, loaded }: { members: RoomMember[]; hostId: string; myId: string; loaded: boolean }) {
  return (
    <section aria-labelledby="listeners-heading" className="rounded-3xl bg-white p-6 shadow-xl">
      <h2 id="listeners-heading" className="font-serif text-xl font-semibold text-eggplant-950">
        In the room {loaded && <span className="text-base font-normal text-eggplant-700">({members.length})</span>}
      </h2>
      {!loaded ? (
        <p className="mt-3 text-sm text-eggplant-700">Connecting…</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {members.map((member) => (
            <li key={member.clientId} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blossom-400 to-viola-700 text-sm font-semibold text-white"
              >
                {member.name.charAt(0).toUpperCase() || "?"}
              </span>
              <span className="truncate text-eggplant-900">
                {member.name}
                {member.clientId === myId && <span className="text-eggplant-700"> (you)</span>}
              </span>
              {member.clientId === hostId && (
                <span className="ml-auto rounded-full bg-blossom-50 px-2 py-0.5 text-xs font-semibold text-blossom-700">Host</span>
              )}
            </li>
          ))}
          {members.length === 0 && <li className="text-sm text-eggplant-700">No one’s here yet.</li>}
        </ul>
      )}
    </section>
  );
}
