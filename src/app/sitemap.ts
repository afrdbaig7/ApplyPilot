import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const ROLE_SLUGS = ["software-engineer", "frontend-engineer", "backend-engineer", "data-analyst", "product-manager"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXTAUTH_URL || "https://applypilot.app").replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/jobs`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/privacy`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/terms`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const [fresherCount, companies] = await Promise.all([
      db.job.count({ where: { closedAt: null, isFresher: true } }),
      db.job.groupBy({
        by: ["companySlug"],
        where: { closedAt: null, companySlug: { not: "" } },
        _count: { _all: true },
      }),
    ]);

    if (fresherCount > 0) {
      entries.push({ url: `${base}/jobs/fresher`, changeFrequency: "daily", priority: 0.8 });
    }

    for (const c of companies) {
      if (c._count._all > 0) {
        entries.push({
          url: `${base}/jobs/company/${encodeURIComponent(c.companySlug)}`,
          changeFrequency: "daily",
          priority: 0.7,
        });
      }
    }

    for (const slug of ROLE_SLUGS) {
      const words = slug.split("-");
      const count = await db.job.count({
        where: {
          closedAt: null,
          AND: words.map((w) => ({ title: { contains: w, mode: "insensitive" } })),
        },
      });
      if (count > 0) {
        entries.push({
          url: `${base}/jobs/role/${slug}`,
          changeFrequency: "daily",
          priority: 0.7,
        });
      }
    }
  } catch {
    // Keep static URLs if database is unavailable during sitemap generation.
  }

  return entries;
}
