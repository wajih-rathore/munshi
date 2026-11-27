// Served at /manifest.webmanifest and linked into <head> by Next. Name comes from APP_NAME so a rename is one line.
import type { MetadataRoute } from "next";
import { APP_NAME } from "@/config/app";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: APP_NAME,
    start_url: "/bank",
    display: "standalone",
    background_color: "#F3F4F0", // porcelain; theme = the cobalt header of the bank home (docs/DESIGN.md §8)
    theme_color: "#1F48AE",
    // Chrome's install criteria want 192 and 512 px PNGs, and no favicon here: with the 48 px .ico listed as
    // "sizes: any", Chrome reported "no acceptable icon" and would not install. One full-bleed drawing serves both
    // purposes: the VerbiMark (src/ui/Mark.tsx) on a void square, its pill inside the maskable safe zone.
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
