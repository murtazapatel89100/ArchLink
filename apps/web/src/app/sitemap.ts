import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { source } from "@/lib/source";

export default function sitemap(): MetadataRoute.Sitemap {
  const docs = source.getPages().map((page) => ({
    url: `${site.url}${page.url}`,
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [{ url: site.url, changeFrequency: "weekly", priority: 1 }, ...docs];
}
