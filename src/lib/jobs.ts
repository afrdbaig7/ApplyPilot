import { z } from "zod";
import { db } from "./db";

export type NormalizedJob = {
  source: "lever" | "greenhouse" | "ashby" | "workable" | "smartrecruiters";
  externalId: string;
  company: string;
  title: string;
  location: string;
  url: string;
  description: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
};

export interface JobSourceAdapter {
  source: NormalizedJob["source"];
  fetchJobs(companySlug: string, companyName: string): Promise<NormalizedJob[]>;
}

export const boards = [
  { slug: "zoox", name: "Zoox" },
  { slug: "wealthsimple", name: "Wealthsimple" },
  { slug: "palantir", name: "Palantir" },
  { slug: "spotify", name: "Spotify" },
];

export const CURATED_SOURCES: { source: NormalizedJob["source"]; slug: string; name: string }[] = [
  { source: "lever", slug: "zoox", name: "Zoox" },
  { source: "lever", slug: "wealthsimple", name: "Wealthsimple" },
  { source: "lever", slug: "palantir", name: "Palantir" },
  { source: "lever", slug: "spotify", name: "Spotify" },
  { source: "greenhouse", slug: "razorpay", name: "Razorpay" },
  { source: "greenhouse", slug: "groww", name: "Groww" },
  { source: "greenhouse", slug: "postman", name: "Postman" },
  { source: "ashby", slug: "browserstack", name: "BrowserStack" },
];

const leverPosting = z.object({
  id: z.string(),
  text: z.string(),
  hostedUrl: z.string().url().startsWith("https://"),
  descriptionPlain: z.string().nullish(),
  categories: z.object({ location: z.string().optional() }).optional(),
  salaryRange: z
    .object({ currency: z.string(), interval: z.string(), min: z.number(), max: z.number() })
    .nullish(),
});

export const leverAdapter: JobSourceAdapter = {
  source: "lever",
  async fetchJobs(slug, companyName) {
    const out: NormalizedJob[] = [];
    const pageSize = 100;
    let skip = 0;
    while (skip < 1000) {
      const res = await fetch(
        `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json&limit=${pageSize}&skip=${skip}`,
        { signal: AbortSignal.timeout(7000) }
      );
      if (!res.ok) throw new Error(`Lever unavailable for ${slug}`);
      const rows = z.array(z.unknown()).parse(await res.json());
      for (const row of rows) {
        const parsed = leverPosting.safeParse(row);
        if (!parsed.success) continue;
        const p = parsed.data;
        out.push({
          source: "lever",
          externalId: p.id,
          company: companyName,
          title: p.text,
          location: p.categories?.location ?? "",
          url: p.hostedUrl,
          description: (p.descriptionPlain ?? "").slice(0, 12000),
          salaryMin: p.salaryRange?.min ?? null,
          salaryMax: p.salaryRange?.max ?? null,
          currency: p.salaryRange?.currency ?? null,
        });
      }
      if (rows.length < pageSize) break;
      skip += pageSize;
    }
    return out;
  },
};

export const greenhouseAdapter: JobSourceAdapter = {
  source: "greenhouse",
  async fetchJobs(slug, companyName) {
    const res = await fetch(
      `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!res.ok) throw new Error(`Greenhouse unavailable for ${slug}`);
    const payload = (await res.json()) as {
      jobs?: { id: number; title: string; absolute_url: string; location?: { name?: string }; content?: string }[];
    };
    return (payload.jobs ?? [])
      .filter((j) => j.absolute_url?.startsWith("https://"))
      .map((j) => ({
        source: "greenhouse",
        externalId: String(j.id),
        company: companyName,
        title: j.title,
        location: j.location?.name ?? "",
        url: j.absolute_url,
        description: (j.content ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 12000),
        salaryMin: null,
        salaryMax: null,
        currency: null,
      }));
  },
};

export const ashbyAdapter: JobSourceAdapter = {
  source: "ashby",
  async fetchJobs(slug, companyName) {
    const res = await fetch(
      `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`,
      { signal: AbortSignal.timeout(7000) }
    );
    if (!res.ok) throw new Error(`Ashby unavailable for ${slug}`);
    const payload = (await res.json()) as {
      jobs?: { id: string; title: string; jobUrl: string; location?: string; descriptionPlain?: string }[];
    };
    return (payload.jobs ?? [])
      .filter((j) => j.jobUrl?.startsWith("https://"))
      .map((j) => ({
        source: "ashby",
        externalId: j.id,
        company: companyName,
        title: j.title,
        location: j.location ?? "",
        url: j.jobUrl,
        description: (j.descriptionPlain ?? "").slice(0, 12000),
        salaryMin: null,
        salaryMax: null,
        currency: null,
      }));
  },
};

export const workableAdapter: JobSourceAdapter = {
  source: "workable",
  async fetchJobs(slug, companyName) {
    const res = await fetch(`https://apply.workable.com/api/v3/accounts/${encodeURIComponent(slug)}/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: "", location: [], department: [], worktype: [] }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`Workable unavailable for ${slug}`);
    const payload = (await res.json()) as {
      results?: { shortcode: string; title: string; url?: string; location?: { city?: string } }[];
    };
    return (payload.results ?? []).map((j) => ({
      source: "workable",
      externalId: j.shortcode,
      company: companyName,
      title: j.title,
      location: j.location?.city ?? "",
      url: j.url || `https://apply.workable.com/${slug}/j/${j.shortcode}/`,
      description: "",
      salaryMin: null,
      salaryMax: null,
      currency: null,
    }));
  },
};

export const smartRecruitersAdapter: JobSourceAdapter = {
  source: "smartrecruiters",
  async fetchJobs(slug, companyName) {
    const res = await fetch(`https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(slug)}/postings`, {
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`SmartRecruiters unavailable for ${slug}`);
    const payload = (await res.json()) as {
      content?: { id: string; name: string; location?: { city?: string }; ref?: string }[];
    };
    return (payload.content ?? []).map((j) => ({
      source: "smartrecruiters",
      externalId: j.id,
      company: companyName,
      title: j.name,
      location: j.location?.city ?? "",
      url: `https://jobs.smartrecruiters.com/${slug}/${j.id}`,
      description: "",
      salaryMin: null,
      salaryMax: null,
      currency: null,
    }));
  },
};

const adapters: Record<NormalizedJob["source"], JobSourceAdapter> = {
  lever: leverAdapter,
  greenhouse: greenhouseAdapter,
  ashby: ashbyAdapter,
  workable: workableAdapter,
  smartrecruiters: smartRecruitersAdapter,
};

export async function ingestJobs(sources = CURATED_SOURCES) {
  const now = new Date();
  let upserted = 0;
  for (const src of sources) {
    try {
      const rows = await adapters[src.source].fetchJobs(src.slug, src.name);
      for (const job of rows) {
        await db.job.upsert({
          where: { source_externalId: { source: job.source, externalId: job.externalId } },
          create: { ...job, firstSeen: now, lastSeen: now },
          update: {
            title: job.title,
            location: job.location,
            description: job.description,
            salaryMin: job.salaryMin,
            salaryMax: job.salaryMax,
            currency: job.currency,
            lastSeen: now,
            closedAt: null,
          },
        });
        upserted++;
      }
      const activeIds = rows.map((r) => r.externalId);
      if (activeIds.length > 0) {
        await db.job.updateMany({
          where: { source: src.source, company: src.name, closedAt: null, externalId: { notIn: activeIds } },
          data: { closedAt: now },
        });
      }
    } catch {
      // Skip unavailable board without failing the batch.
    }
  }
  return { upserted };
}
