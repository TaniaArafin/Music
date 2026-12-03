import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { features } from "@/lib/env";
import { isRoomCode } from "@/features/rooms/code";
import { createRoomTokenRequest } from "@/features/rooms/realtime/ably-server";

const noStore = { "Cache-Control": "no-store" };

const error = (message: string, status: number) => Response.json({ error: message }, { status, headers: noStore });

// Signed-in users get a token for one room: subscribe + presence only, clientId = their user id.
export async function GET(request: NextRequest) {
  if (!features.rooms) return error("Listen Together isn’t set up.", 503);

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return error("Sign in to join a room.", 401);

  const code = request.nextUrl.searchParams.get("room") ?? "";
  if (!isRoomCode(code)) return error("Unknown room.", 400);

  try {
    const room = await db.room.findUnique({ where: { code }, select: { id: true } });
    if (!room) return error("Unknown room.", 404);
    const tokenRequest = await createRoomTokenRequest(code, userId);
    if (!tokenRequest) return error("Listen Together isn’t set up.", 503);
    return Response.json(tokenRequest, { headers: noStore });
  } catch {
    return error("Couldn’t connect to the room.", 502);
  }
}
