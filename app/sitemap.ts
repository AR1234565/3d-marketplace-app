import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://YOUR_DOMAIN"
  return [
    { url: `${base}/`, lastModified: new Date() },
    { url: `${base}/marketplace`, lastModified: new Date() },
    { url: `${base}/community`, lastModified: new Date() },
    { url: `${base}/dashboard`, lastModified: new Date() }
  ]
}
