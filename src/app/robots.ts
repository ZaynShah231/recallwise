import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/dashboard", "/items", "/history", "/settings", "/billing", "/admin", "/auth/", "/r"] }],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
