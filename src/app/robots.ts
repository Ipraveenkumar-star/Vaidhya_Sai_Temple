import type { MetadataRoute } from "next";
import { getSiteMode } from "@/config/temple";

export default function robots(): MetadataRoute.Robots {
  // Demo builds must never be listed by search engines.
  if (getSiteMode() === "demo") return { rules: { userAgent: "*", disallow: "/" } };
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }, sitemap: `${base}/sitemap.xml` };
}
