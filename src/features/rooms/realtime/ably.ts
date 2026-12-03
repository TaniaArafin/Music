import * as Ably from "ably";
import type { ConnectionStatus, PresenceMember, RealtimeClient } from "./types";

function toStatus(state: Ably.ConnectionState): ConnectionStatus {
  switch (state) {
    case "connected":
      return "connected";
    case "initialized":
    case "connecting":
      return "connecting";
    case "disconnected":
    case "suspended":
      return "reconnecting";
    case "failed":
      return "failed";
    default:
      return "closed";
  }
}

function toMembers(messages: Ably.PresenceMessage[]): PresenceMember[] {
  return messages.map((m) => ({ clientId: m.clientId ?? "", data: m.data as unknown }));
}

/**
 * Browser Ably client for one room. The token comes from /api/ably-token, which only grants
 * subscribe + presence on this room's channel, and fixes clientId to the signed-in user.
 */
export function createAblyRealtimeClient(roomCode: string): RealtimeClient {
  const realtime = new Ably.Realtime({
    authCallback: (_params, callback) => {
      fetch(`/api/ably-token?room=${encodeURIComponent(roomCode)}`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) throw new Error(`Token request failed (${response.status})`);
          callback(null, (await response.json()) as Ably.TokenRequest);
        })
        .catch((error: unknown) => callback(error instanceof Error ? error.message : "Token request failed", null));
    },
    // Leave presence right away when the tab closes instead of waiting for a timeout.
    closeOnUnload: true,
  });

  return {
    subscribe(channel, handler) {
      const listener = (message: Ably.InboundMessage) => handler({ name: message.name ?? "", data: message.data as unknown });
      const ch = realtime.channels.get(channel);
      void ch.subscribe(listener).catch(() => undefined);
      return () => ch.unsubscribe(listener);
    },

    async enterPresence(channel, data) {
      await realtime.channels.get(channel).presence.enter(data);
    },

    onPresence(channel, handler) {
      const presence = realtime.channels.get(channel).presence;
      let active = true;
      const emit = async (message: Ably.PresenceMessage) => {
        try {
          const members = await presence.get();
          if (active) {
            handler({ action: message.action, clientId: message.clientId ?? "", data: message.data as unknown, members: toMembers(members) });
          }
        } catch {
          // The channel is detached (disconnected); the next event after reconnecting refreshes the list.
        }
      };
      const listener = (message: Ably.PresenceMessage) => void emit(message);
      void presence.subscribe(listener).catch(() => undefined);
      // Report the people already in the room.
      void presence
        .get()
        .then((members) => {
          if (active) handler({ action: "present", clientId: "", data: null, members: toMembers(members) });
        })
        .catch(() => undefined);
      return () => {
        active = false;
        presence.unsubscribe(listener);
      };
    },

    onConnectionChange(handler) {
      const listener = (change: Ably.ConnectionStateChange) => handler(toStatus(change.current));
      realtime.connection.on(listener);
      handler(toStatus(realtime.connection.state));
      return () => realtime.connection.off(listener);
    },

    close() {
      realtime.close();
    },
  };
}
