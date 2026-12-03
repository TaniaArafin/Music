import type { Metadata } from "next";
import "./globals.css";
import { AudioEngine } from "@/features/player/AudioEngine";
import { PlayerBar } from "@/features/player/PlayerBar";
import { KeyboardShortcuts } from "@/features/player/KeyboardShortcuts";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Music.io", template: "%s · Music.io" },
  openGraph: { siteName: "Music.io", type: "website" },
  twitter: { card: "summary_large_image" },
  description: "Where every emotion finds its sound. Stream, collect and share music.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-blossom-600 px-5 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <div id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </div>
        <AudioEngine />
        <PlayerBar />
        <KeyboardShortcuts />
      </body>
    </html>
  );
}
