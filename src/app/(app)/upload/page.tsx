import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { features } from "@/lib/env";
import { PageShell } from "@/components/layout/PageShell";
import { buttonClass } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { UploadForm } from "@/features/uploads/components/UploadForm";

export const metadata: Metadata = { title: "Upload a song" };

function UploadsNotSetUp() {
  return (
    <div role="status" className="rounded-3xl bg-white p-8 text-center shadow-xl">
      <h2 className="font-serif text-2xl font-semibold text-eggplant-950">Uploads aren’t set up yet</h2>
      <p className="mt-3 text-eggplant-700">
        This copy of Music.io has no file storage connected, so songs can’t be uploaded right now. Everything else works as usual.
      </p>
      <Link href="/browse" className={buttonClass("primary", "mt-6")}>
        Browse music instead
      </Link>
    </div>
  );
}

// Reads the session, so it renders inside the page's <Suspense> boundary.
async function Upload() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return <UploadForm defaultArtistName={session.user.name ?? ""} />;
}

export default function UploadPage() {
  return (
    <PageShell title={<>Upload a <span className="text-blossom-300">Song</span></>} subtitle="Share your own music. It appears in your library right away.">
      <div className="mx-auto max-w-2xl">
        {features.uploads ? (
          <Suspense fallback={<Skeleton className="h-96" />}>
            <Upload />
          </Suspense>
        ) : (
          <UploadsNotSetUp />
        )}
      </div>
    </PageShell>
  );
}
