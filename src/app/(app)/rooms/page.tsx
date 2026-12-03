import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { features } from "@/lib/env";
import { PageShell } from "@/components/layout/PageShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { CreateRoomButton } from "@/features/rooms/components/CreateRoomButton";
import { JoinRoomForm } from "@/features/rooms/components/JoinRoomForm";
import { RoomsUnavailable } from "@/features/rooms/components/RoomsUnavailable";

export const metadata: Metadata = { title: "Listen Together" };

async function RoomsContent() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!features.rooms) return <RoomsUnavailable />;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section aria-labelledby="create-heading" className="rounded-3xl bg-white p-8 shadow-xl">
        <h2 id="create-heading" className="font-serif text-2xl font-semibold text-eggplant-950">
          Start a room
        </h2>
        <p className="mb-6 mt-3 text-eggplant-700">
          You’re the host: what you play, everyone hears, in sync. Share the code or link with friends.
        </p>
        <CreateRoomButton />
      </section>
      <section aria-labelledby="join-heading" className="rounded-3xl bg-white p-8 shadow-xl">
        <h2 id="join-heading" className="font-serif text-2xl font-semibold text-eggplant-950">
          Join a room
        </h2>
        <p className="mb-6 mt-3 text-eggplant-700">Got a code from a friend? Enter it to listen along.</p>
        <JoinRoomForm />
      </section>
    </div>
  );
}

export default function RoomsPage() {
  return (
    <PageShell
      title={
        <>
          Listen <span className="text-blossom-300">Together</span>
        </>
      }
      subtitle="Play music with friends in real time."
    >
      <Suspense fallback={<Skeleton className="h-56" />}>
        <RoomsContent />
      </Suspense>
    </PageShell>
  );
}
