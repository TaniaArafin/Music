"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 300;

// Updates /search?q= while typing (debounced), so results are always shareable by URL.
export function LiveSearch({ defaultValue }: { defaultValue: string }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const q = value.trim();
      router.replace(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, router]);

  return (
    <form
      action="/search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = value.trim();
        router.replace(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
      }}
      className="mx-auto flex w-full max-w-2xl items-center rounded-full bg-white p-1.5 shadow-[0_10px_40px_rgba(0,0,0,0.25)] ring-4 ring-white/20"
    >
      <label htmlFor="live-search" className="sr-only">
        Search songs, artists and albums
      </label>
      <input
        id="live-search"
        name="q"
        type="search"
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Find your Favorite Songs"
        className="min-w-0 flex-1 bg-transparent px-6 py-3 tracking-wide text-eggplant-900 placeholder-eggplant-400 outline-none"
      />
      <button type="submit" className="rounded-full bg-blossom-600 px-8 py-3 font-semibold tracking-wide text-white shadow-md transition hover:bg-blossom-700 md:px-16">
        Search
      </button>
    </form>
  );
}
