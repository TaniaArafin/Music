import "server-only";
import * as Ably from "ably";
import { env } from "@/lib/env";
import { roomChannel } from "../code";
import type { RoomStateMessage } from "../types";

// One REST client per server process. Publishing happens only here, never in the browser.
const globalForAbly = globalThis as unknown as { ablyRest?: Ably.Rest };

function rest(): Ably.Rest | null {
  if (!env.ABLY_API_KEY) return null;
  globalForAbly.ablyRest ??= new Ably.Rest({ key: env.ABLY_API_KEY });
  return globalForAbly.ablyRest;
}

export async function publishRoomState(code: string, message: RoomStateMessage): Promise<boolean> {
  const client = rest();
  if (!client) return false;
  try {
    await client.channels.get(roomChannel(code)).publish("state", message);
    return true;
  } catch {
    return false;
  }
}

/** A signed token request: subscribe + presence on this one room channel, never publish. */
export async function createRoomTokenRequest(code: string, clientId: string): Promise<Ably.TokenRequest | null> {
  const client = rest();
  if (!client) return null;
  return client.auth.createTokenRequest({
    clientId,
    capability: { [roomChannel(code)]: ["subscribe", "presence"] },
    ttl: 60 * 60 * 1000,
  });
}
