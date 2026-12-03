import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { features } from "@/lib/env";
import { PageShell } from "@/components/layout/PageShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { isRoomCode, normalizeRoomCode } from "@/features/rooms/code";
import { loadRoom } from "@/features/rooms/server";
import { RoomView } from "@/features/rooms/components/RoomView";
import { RoomsUnavailable } from "@/features/rooms/components/RoomsUnavailable";

export const metadata: Metadata = { title: "Listen Together room" };

async function Room({ params }: { params: PageProps<"/room/[code]">["params"] }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (!features.rooms) return <RoomsUnavailable />;

  const { code: rawCode } = await params;
  const code = normalizeRoomCode(rawCode);
  if (!isRoomCode(code)) notFound();
  if (code !== rawCode) redirect(`/room/${code}`);

  // Late joiners start from the saved state; live updates come through Ably.
  const room = await loadRoom(code);
  if (!room) notFound();

  return (
    <RoomView
      code={room.code}
      hostId={room.hostId}
      hostName={room.hostName}
      me={{ id: session.user.id, name: session.user.name ?? "Listener" }}
      initialState={room.state}
    />
  );
}

export default function RoomPage(props: PageProps<"/room/[code]">) {
  return (
    <PageShell
      title={
        <>
          Listen <span className="text-blossom-300">Together</span>
        </>
      }
      subtitle={
        <Link href="/rooms" className="underline-offset-4 hover:text-blossom-300 hover:underline">
          ← All rooms
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-72" />}>
        <Room params={props.params} />
      </Suspense>
    </PageShell>
  );
}
