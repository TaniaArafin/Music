"use client";

import { useState, useSyncExternalStore } from "react";

const subscribeNoop = () => () => undefined;
const getOrigin = () => window.location.origin;
const getServerOrigin = () => "";

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const handleClick = () => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => undefined);
  };
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      className="shrink-0 rounded-full bg-blossom-50 px-4 py-2 text-sm font-semibold text-blossom-700 hover:bg-blossom-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blossom-200"
    >
      <span aria-live="polite">{copied ? "Copied!" : "Copy"}</span>
    </button>
  );
}

export function ShareRoom({ code }: { code: string }) {
  const origin = useSyncExternalStore(subscribeNoop, getOrigin, getServerOrigin);
  const link = `${origin}/room/${code}`;

  return (
    <section aria-labelledby="share-heading" className="rounded-3xl bg-white p-6 shadow-xl">
      <h2 id="share-heading" className="font-serif text-xl font-semibold text-eggplant-950">
        Invite friends
      </h2>
      <dl className="mt-4 space-y-3">
        <div className="flex items-center gap-3">
          <dt className="w-12 shrink-0 text-sm text-eggplant-700">Code</dt>
          <dd className="flex min-w-0 flex-1 items-center justify-between gap-3">
            <span className="font-mono text-2xl font-bold tracking-[0.3em] text-eggplant-950">{code}</span>
            <CopyButton text={code} label="Copy room code" />
          </dd>
        </div>
        <div className="flex items-center gap-3">
          <dt className="w-12 shrink-0 text-sm text-eggplant-700">Link</dt>
          <dd className="flex min-w-0 flex-1 items-center justify-between gap-3">
            <span className="truncate text-sm text-eggplant-700">{link}</span>
            <CopyButton text={link} label="Copy share link" />
          </dd>
        </div>
      </dl>
    </section>
  );
}
