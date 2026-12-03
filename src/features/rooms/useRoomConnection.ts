"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { roomChannel } from "./code";
import type { ConnectionStatus, PresenceEvent, RealtimeClient } from "./realtime/types";
import { presenceDataSchema, roomStateMessageSchema, type RoomMember, type RoomStateMessage } from "./types";

type Options = {
  code: string;
  myName: string;
  onState: (state: RoomStateMessage) => void;
  /** Called after Ably reconnects, so the room can catch up from the saved state. */
  onReconnect: () => void;
  onPresence?: (event: PresenceEvent) => void;
};

function membersFrom(event: PresenceEvent): RoomMember[] {
  const byId = new Map<string, RoomMember>();
  for (const member of event.members) {
    if (!member.clientId || byId.has(member.clientId)) continue; // One entry per person, even with several tabs.
    const data = presenceDataSchema.safeParse(member.data);
    byId.set(member.clientId, { clientId: member.clientId, name: data.success ? data.data.name : "Listener" });
  }
  return [...byId.values()];
}

export function useRoomConnection({ code, myName, onState, onReconnect, onPresence }: Options) {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [presenceLoaded, setPresenceLoaded] = useState(false);

  const handleState = useEffectEvent(onState);
  const handleReconnect = useEffectEvent(onReconnect);
  const handlePresence = useEffectEvent((event: PresenceEvent) => onPresence?.(event));
  const getName = useEffectEvent(() => myName);

  useEffect(() => {
    const channel = roomChannel(code);
    let client: RealtimeClient | null = null;
    let cancelled = false;
    let lostConnection = false;
    const cleanups: (() => void)[] = [];

    // Loaded on demand so the Ably SDK only downloads on room pages.
    void import("./realtime/ably")
      .then(({ createAblyRealtimeClient }) => {
        if (cancelled) return;
        client = createAblyRealtimeClient(code);
        cleanups.push(
          client.onConnectionChange((next) => {
            setStatus(next);
            if (next === "reconnecting" || next === "failed") lostConnection = true;
            if (next === "connected" && lostConnection) {
              lostConnection = false;
              handleReconnect();
            }
          }),
          client.subscribe(channel, (message) => {
            if (message.name !== "state") return;
            const state = roomStateMessageSchema.safeParse(message.data);
            if (state.success) handleState(state.data);
          }),
          client.onPresence(channel, (event) => {
            setMembers(membersFrom(event));
            setPresenceLoaded(true);
            handlePresence(event);
          }),
        );
        client.enterPresence(channel, { name: getName() }).catch(() => undefined);
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });

    return () => {
      cancelled = true;
      cleanups.forEach((cleanup) => cleanup());
      client?.close();
    };
  }, [code]);

  return { status, members, presenceLoaded };
}
