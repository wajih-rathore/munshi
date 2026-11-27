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
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
