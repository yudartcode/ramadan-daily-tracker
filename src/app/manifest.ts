import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH;

// Required by the static export.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ramadan Daily",
    short_name: "Ramadan",
    description: "Catat habit harian selama bulan Ramadan",
    id: `${BASE}/today/`,
    lang: "id",
    start_url: `${BASE}/today/`,
    display: "standalone",
    background_color: "#f6f4ee",
    theme_color: "#0f6b4f",
    icons: [
      { src: `${BASE}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${BASE}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: `${BASE}/icon.svg`, sizes: "any", type: "image/svg+xml" },
    ],
  };
}
