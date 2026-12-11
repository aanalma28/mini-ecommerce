import type { MetadataRoute } from "next";

import { getSitemapEntries } from "@/lib/repositories/sitemap";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url.replace(/\/$/, "");
  let entries: Array<{ path: string; lastModified?: string }> = [
    { path: "/" },
    { path: "/produk" },
  ];

  try {
    entries = await getSitemapEntries();
  } catch (error) {
    console.error("Gagal membuat sitemap:", error);
  }

  return entries.map((entry) => ({
    url: `${baseUrl}${entry.path}`,
    lastModified: entry.lastModified ? new Date(entry.lastModified) : undefined,
    changeFrequency: entry.path === "/produk" ? "daily" : "weekly",
    priority: entry.path === "/" ? 1 : entry.path.startsWith("/toko/") ? 0.7 : 0.8,
  }));
}
