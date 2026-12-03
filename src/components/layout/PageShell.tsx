import type { ReactNode } from "react";
import { Hero } from "./Hero";

// Standard page: curved header with a title, then the content card area.
export function PageShell({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <main>
      <Hero>
        <h1 className="text-center font-serif text-4xl font-bold text-white md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-4 text-center text-eggplant-200">{subtitle}</p>}
      </Hero>
      <div className="mx-auto -mt-16 mb-16 max-w-6xl space-y-12 px-4">{children}</div>
    </main>
  );
}
