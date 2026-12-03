// The app talks to realtime through this interface only. Ably is the one adapter (./ably.ts),
// so tests and a future provider can swap it out without touching the room UI.

export type Unsubscribe = () => void;

export type RealtimeMessage = { name: string; data: unknown };

export type PresenceMember = { clientId: string; data: unknown };

export type PresenceEvent = {
  action: "enter" | "leave" | "update" | "present" | "absent";
  clientId: string;
  data: unknown;
  /** Everyone in the channel after this event. */
  members: PresenceMember[];
};

export type ConnectionStatus = "connecting" | "connected" | "reconnecting" | "failed" | "closed";

export interface RealtimeClient {
  subscribe(channel: string, handler: (message: RealtimeMessage) => void): Unsubscribe;
  enterPresence(channel: string, data: unknown): Promise<void>;
  onPresence(channel: string, handler: (event: PresenceEvent) => void): Unsubscribe;
  /** Not in the original four, but the room needs it to show "Reconnecting…". */
  onConnectionChange(handler: (status: ConnectionStatus) => void): Unsubscribe;
  close(): void;
}
