import type { MetadataRoute } from "next";

/** Lets people add Arno to their phone's home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Arno, your gym coach",
    short_name: "Arno",
    start_url: "/chat",
    display: "standalone",
    background_color: "#12332a",
    theme_color: "#12332a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
