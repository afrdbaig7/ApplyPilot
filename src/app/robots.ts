import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXTAUTH_URL || "https://applypilot.app").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/jobs", "/jobs/", "/agencies", "/fresher", "/compare/", "/p/", "/privacy", "/terms", "/contact"],
        disallow: ["/workspace", "/workspace/", "/api/", "/login", "/signup", "/forgot-password", "/reset-password"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
