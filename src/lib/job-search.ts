import { Prisma } from "@prisma/client";
import { db } from "./db";
import { extractResumeSkillSet, scoreJobMatch } from "./job-match";

export type JobSearchParams = {
  q?: string;
  country?: string;
  remote?: boolean;
  fresher?: boolean;
  company?: string;
  companySlug?: string;
  roleSlug?: string;
  days?: number;
  sort?: "recent" | "match";
  cursor?: string;
  limit?: number;
  resumeBody?: string | null;
};

export type PublicJobCard = {
  id: string;
  source: string;
  externalId: string;
  company: string;
  companySlug: string;
  title: string;
  location: string;
  country: string;
  remote: boolean;
  seniority: string;
  isFresher: boolean;
  employmentType: string;
  postedAt: string;
  skills: string[];
  url: string;
  description: string;
  descriptionHtml: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  matchScore: number | null;
  matchReason: string | null;
};

type RawJobRow = {
  id: string;
  source: string;
  externalId: string;
  company: string;
  companySlug: string;
  title: string;
  location: string;
  country: string;
  remote: boolean;
  seniority: string;
  isFresher: boolean;
  employmentType: string;
  postedAt: Date;
  skills: string[];
  url: string;
  description: string;
  descriptionHtml: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  rank: number;
};

function decodeCursor(raw?: string): { offset: number } {
  if (!raw) return { offset: 0 };
  try {
    const json = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as { offset?: number };
    const offset = Number(json.offset);
    return { offset: Number.isFinite(offset) && offset >= 0 ? Math.floor(offset) : 0 };
  } catch {
    return { offset: 0 };
  }
}

function encodeCursor(offset: number): string {
  return Buffer.from(JSON.stringify({ offset }), "utf8").toString("base64url");
}

export function slugifyCompany(nameOrSlug: string): string {
  return nameOrSlug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function searchJobs(params: JobSearchParams) {
  const limit = Math.min(Math.max(Number(params.limit || 25), 1), 60);
  const { offset } = decodeCursor(params.cursor);
  const q = params.q?.trim() ?? "";

  const conditions: Prisma.Sql[] = [Prisma.sql`"closedAt" IS NULL`];

  if (q) {
    const like = `%${q}%`;
    conditions.push(
      Prisma.sql`("searchVector" @@ websearch_to_tsquery('english', ${q}) OR "title" ILIKE ${like} OR "company" ILIKE ${like})`,
    );
  }
  if (params.country && params.country !== "all") {
    conditions.push(Prisma.sql`"country" = ${params.country}`);
  }
  if (params.remote) {
    conditions.push(Prisma.sql`"remote" = true`);
  }
  if (params.fresher) {
    conditions.push(Prisma.sql`"isFresher" = true`);
  }
  if (params.companySlug) {
    const norm = params.companySlug.trim().toLowerCase();
    conditions.push(
      Prisma.sql`(LOWER("companySlug") = ${norm} OR LOWER(REGEXP_REPLACE("company", '[^a-zA-Z0-9]+', '-', 'g')) = ${norm})`,
    );
  } else if (params.company) {
    conditions.push(Prisma.sql`"company" ILIKE ${`%${params.company.trim()}%`}`);
  }
  if (params.roleSlug) {
    const roleTerms = params.roleSlug
      .split("-")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .slice(0, 5);
    for (const term of roleTerms) {
      conditions.push(Prisma.sql`"title" ILIKE ${`%${term}%`}`);
    }
  }
  if (params.days && Number.isFinite(params.days) && params.days > 0) {
    const cutoff = new Date(Date.now() - params.days * 24 * 60 * 60 * 1000);
    conditions.push(Prisma.sql`"postedAt" >= ${cutoff}`);
  }

  const whereSql = Prisma.join(conditions, " AND ");
  const rankExpr = q
    ? Prisma.sql`ts_rank_cd("searchVector", websearch_to_tsquery('english', ${q}))`
    : Prisma.sql`0::double precision`;

  const useMatchSort = params.sort === "match" && Boolean(params.resumeBody?.trim());
  const fetchTake = useMatchSort ? 200 : limit + 1;
  const fetchSkip = useMatchSort ? 0 : offset;

  const orderBy = q
    ? Prisma.sql`rank DESC, "postedAt" DESC, "id" ASC`
    : Prisma.sql`"postedAt" DESC, "id" ASC`;

  const rows = await db.$queryRaw<RawJobRow[]>`
    SELECT
      "id", "source", "externalId", "company", "companySlug", "title", "location",
      "country", "remote", "seniority", "isFresher", "employmentType", "postedAt",
      "skills", "url", "description", "descriptionHtml", "salaryMin", "salaryMax", "currency",
      ${rankExpr} AS rank
    FROM "Job"
    WHERE ${whereSql}
    ORDER BY ${orderBy}
    LIMIT ${fetchTake}
    OFFSET ${fetchSkip}
  `;

  const resumeProfile = params.resumeBody?.trim() ? extractResumeSkillSet(params.resumeBody) : null;

  let enriched: PublicJobCard[] = rows.map((row) => {
    const match = resumeProfile
      ? scoreJobMatch(resumeProfile, {
          title: row.title,
          skills: row.skills ?? [],
          description: row.description,
        })
      : null;

    return {
      id: row.id,
      source: row.source,
      externalId: row.externalId,
      company: row.company,
      companySlug: row.companySlug,
      title: row.title,
      location: row.location,
      country: row.country,
      remote: row.remote,
      seniority: row.seniority,
      isFresher: row.isFresher,
      employmentType: row.employmentType,
      postedAt: row.postedAt.toISOString(),
      skills: row.skills ?? [],
      url: row.url,
      description: row.description,
      descriptionHtml: row.descriptionHtml,
      salaryMin: row.salaryMin,
      salaryMax: row.salaryMax,
      currency: row.currency,
      matchScore: match ? match.score : null,
      matchReason: match ? match.reason : null,
    };
  });

  if (useMatchSort) {
    enriched.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0) || b.postedAt.localeCompare(a.postedAt));
    const slice = enriched.slice(offset, offset + limit);
    const hasMore = enriched.length > offset + limit;
    return {
      jobs: slice,
      nextCursor: hasMore ? encodeCursor(offset + limit) : null,
      totalReturned: slice.length,
    };
  }

  const hasMore = enriched.length > limit;
  if (hasMore) enriched = enriched.slice(0, limit);

  return {
    jobs: enriched,
    nextCursor: hasMore ? encodeCursor(offset + limit) : null,
    totalReturned: enriched.length,
  };
}

export async function getJobFacets() {
  const [countries, companies, openCount, fresherCount] = await Promise.all([
    db.job.groupBy({
      by: ["country"],
      where: { closedAt: null },
      _count: { _all: true },
      orderBy: { country: "asc" },
    }),
    db.job.groupBy({
      by: ["company", "companySlug"],
      where: { closedAt: null },
      _count: { _all: true },
      orderBy: { company: "asc" },
    }),
    db.job.count({ where: { closedAt: null } }),
    db.job.count({ where: { closedAt: null, isFresher: true } }),
  ]);

  return {
    openCount,
    fresherCount,
    countries: countries.map((c) => ({ country: c.country, count: c._count._all })),
    companies: companies
      .filter((c) => c.companySlug)
      .map((c) => ({ company: c.company, slug: c.companySlug, count: c._count._all })),
  };
}
