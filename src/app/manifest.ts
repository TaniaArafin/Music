import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Music.io",
    short_name: "Music.io",
    description: "Where every emotion finds its sound.",
    start_url: "/",
    display: "standalone",
    background_color: "#f9f6f8",
    theme_color: "#6e4555",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
