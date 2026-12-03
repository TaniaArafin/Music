import { Skeleton } from "@/components/ui/Skeleton";
import { features } from "@/lib/env";

export function CatalogUnavailable() {
  return (
    <div role="alert" className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-eggplant-100">
      <h2 className="font-serif text-xl font-semibold text-eggplant-950">
        {features.catalog ? "Catalog unavailable" : "The music catalog isn’t set up yet"}
      </h2>
      <p className="mt-2 text-eggplant-700">
        {features.catalog
          ? "We couldn’t reach the music catalog. Please try again in a moment."
          : "Add a free Jamendo client ID as JAMENDO_CLIENT_ID to stream music. Your uploads still play."}
      </p>
    </div>
  );
}

export function TrackListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-label="Loading songs">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-14" />
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="aspect-square" />
      ))}
    </div>
  );
}

export function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 font-serif text-2xl font-semibold text-eggplant-950">{children}</h2>;
}
