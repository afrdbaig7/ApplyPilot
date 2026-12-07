import { z } from "zod";
import { db } from "./db";
import { classifyJob } from "./job-classify";

export type JobSourceKind = "lever" | "greenhouse" | "ashby" | "workable" | "smartrecruiters";

export type NormalizedJob = {
  source: JobSourceKind;
  externalId: string;
  company: string;
  companySlug: string;
  title: string;
  location: string;
  url: string;
  description: string;
  descriptionHtml: string;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: string | null;
  postedAt: Date;
};

export type ExistingDescriptionMap = Map<string, { description: string; descriptionHtml: string }>;

export interface JobSourceAdapter {
  source: JobSourceKind;
  fetchJobs(
    companySlug: string,
    companyName: string,
    options?: {
      existingDescriptions?: ExistingDescriptionMap;
      politeDelayMs?: number;
    },
  ): Promise<NormalizedJob[]>;
}

const USER_AGENT = "ApplyPilot-JobIndexer/1.0 (+https://applypilot.app)";
const lastRequestByHost = new Map<string, number>();

export function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<\/(p|div|li|h1|h2|h3|h4|br|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function sanitizeJobHtml(rawHtml: string): string {
  if (!rawHtml) return "";
  return rawHtml
    .replace(/<(script|style|iframe|object|embed|svg|math|form|input|button)[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|link|meta|base)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|data|vbscript):[^"']*\2/gi, '$1="#"')
    .trim()
    .slice(0, 24000);
}

function toValidDate(value: unknown, fallback = new Date()): Date {
  if (typeof value === "number" && Number.isFinite(value)) {
    const ms = value > 1e12 ? value : value * 1000;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? fallback : d;
  }
  if (typeof value === "string" && value.trim()) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? fallback : d;
  }
  return fallback;
}

async function waitForHost(url: string, minDelayMs: number) {
  if (minDelayMs <= 0) return;
  let host = "default";
  try {
    host = new URL(url).host;
  } catch {
    return;
  }
  const prev = lastRequestByHost.get(host) ?? 0;
  const elapsed = Date.now() - prev;
  if (elapsed < minDelayMs) {
    await new Promise((r) => setTimeout(r, minDelayMs - elapsed));
  }
  lastRequestByHost.set(host, Date.now());
}

async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  options?: { retries?: number; timeoutMs?: number; politeDelayMs?: number },
): Promise<Response> {
  const retries = options?.retries ?? 2;
  const timeoutMs = options?.timeoutMs ?? 8000;
  const politeDelayMs = options?.politeDelayMs ?? 120;

  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    await waitForHost(url, politeDelayMs);
    try {
      const headers = new Headers(init.headers);
      if (!headers.has("User-Agent")) headers.set("User-Agent", USER_AGENT);
      const res = await fetch(url, {
        ...init,
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        const retryAfter = Number(res.headers.get("retry-after") || "0");
        const backoffMs =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 4000)
            : 400 * (attempt + 1);
        await new Promise((r) => setTimeout(r, backoffMs));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Request failed for ${url}`);
}

export const boards = [
  { slug: "zoox", name: "Zoox" },
  { slug: "palantir", name: "Palantir" },
  { slug: "spotify", name: "Spotify" },
  { slug: "cred", name: "CRED" },
];

// All 56 sources verified live against public ATS board APIs.
export const CURATED_SOURCES: {
  source: JobSourceKind;
  slug: string;
  name: string;
  country: string;
}[] = [
  // India-first tech & startups (prioritizing teams that hire freshers & early-career engineers)
  { source: "greenhouse", slug: "razorpaysoftwareprivatelimited", name: "Razorpay", country: "India" },
  { source: "greenhouse", slug: "groww", name: "Groww", country: "India" },
  { source: "greenhouse", slug: "druva", name: "Druva", country: "India" },
  { source: "greenhouse", slug: "zscaler", name: "Zscaler", country: "India" },
  { source: "greenhouse", slug: "rubrik", name: "Rubrik", country: "India" },
  { source: "greenhouse", slug: "clear", name: "ClearTax", country: "India" },
  { source: "greenhouse", slug: "zenoti", name: "Zenoti", country: "India" },
  { source: "greenhouse", slug: "commerceiq", name: "CommerceIQ", country: "India" },
  { source: "greenhouse", slug: "purestorage", name: "Pure Storage", country: "India" },
  { source: "lever", slug: "cred", name: "CRED", country: "India" },
  { source: "lever", slug: "paytm", name: "Paytm", country: "India" },
  { source: "lever", slug: "meesho", name: "Meesho", country: "India" },
  { source: "lever", slug: "hevo", name: "Hevo Data", country: "India" },
  { source: "lever", slug: "fampay", name: "FamPay", country: "India" },
  { source: "ashby", slug: "sarvam", name: "Sarvam AI", country: "India" },
  { source: "ashby", slug: "composio", name: "Composio", country: "India" },
  { source: "smartrecruiters", slug: "freshworks", name: "Freshworks", country: "India" },
  { source: "smartrecruiters", slug: "Swiggy", name: "Swiggy", country: "India" },
  { source: "smartrecruiters", slug: "Sutherland", name: "Sutherland", country: "India" },
  // Global tech companies with large India & remote engineering centers
  { source: "greenhouse", slug: "stripe", name: "Stripe", country: "Global" },
  { source: "greenhouse", slug: "databricks", name: "Databricks", country: "Global" },
  { source: "greenhouse", slug: "cloudflare", name: "Cloudflare", country: "Global" },
  { source: "greenhouse", slug: "mongodb", name: "MongoDB", country: "Global" },
  { source: "greenhouse", slug: "elastic", name: "Elastic", country: "Global" },
  { source: "greenhouse", slug: "okta", name: "Okta", country: "Global" },
  { source: "greenhouse", slug: "twilio", name: "Twilio", country: "Global" },
  { source: "greenhouse", slug: "toast", name: "Toast", country: "Global" },
  { source: "greenhouse", slug: "airbnb", name: "Airbnb", country: "Global" },
  { source: "greenhouse", slug: "coinbase", name: "Coinbase", country: "Global" },
  { source: "greenhouse", slug: "coursera", name: "Coursera", country: "Global" },
  { source: "greenhouse", slug: "figma", name: "Figma", country: "Global" },
  { source: "greenhouse", slug: "vercel", name: "Vercel", country: "Global" },
  { source: "greenhouse", slug: "gitlab", name: "GitLab", country: "Global" },
  { source: "greenhouse", slug: "discord", name: "Discord", country: "Global" },
  { source: "greenhouse", slug: "reddit", name: "Reddit", country: "Global" },
  { source: "greenhouse", slug: "dropbox", name: "Dropbox", country: "Global" },
  { source: "greenhouse", slug: "duolingo", name: "Duolingo", country: "Global" },
  { source: "greenhouse", slug: "chime", name: "Chime", country: "Global" },
  { source: "greenhouse", slug: "lyft", name: "Lyft", country: "Global" },
  { source: "greenhouse", slug: "intercom", name: "Intercom", country: "Global" },
  { source: "greenhouse", slug: "datadog", name: "Datadog", country: "Global" },
  { source: "greenhouse", slug: "anthropic", name: "Anthropic", country: "Global" },
  { source: "greenhouse", slug: "canonical", name: "Canonical", country: "Global" },
  { source: "greenhouse", slug: "grafanalabs", name: "Grafana Labs", country: "Global" },
  { source: "greenhouse", slug: "cockroachlabs", name: "Cockroach Labs", country: "Global" },
  { source: "greenhouse", slug: "netlify", name: "Netlify", country: "Global" },
  { source: "lever", slug: "spotify", name: "Spotify", country: "Global" },
  { source: "lever", slug: "palantir", name: "Palantir", country: "Global" },
  { source: "lever", slug: "zoox", name: "Zoox", country: "United States" },
  { source: "ashby", slug: "linear", name: "Linear", country: "Global" },
  { source: "ashby", slug: "posthog", name: "PostHog", country: "Global" },
  { source: "ashby", slug: "replit", name: "Replit", country: "Global" },
  { source: "ashby", slug: "perplexity", name: "Perplexity", country: "Global" },
  { source: "ashby", slug: "supabase", name: "Supabase", country: "Global" },
  { source: "ashby", slug: "notion", name: "Notion", country: "Global" },
  { source: "ashby", slug: "langchain", name: "LangChain", country: "Global" },
];

const leverPosting = z.object({
  id: z.string(),
  text: z.string(),
  hostedUrl: z.string().url().startsWith("https://"),
  descriptionPlain: z.string().nullish(),
  description: z.string().nullish(),
  createdAt: z.number().nullish(),
  categories: z.object({ location: z.string().optional() }).optional(),
  salaryRange: z
    .object({ currency: z.string(), interval: z.string(), min: z.number(), max: z.number() })
    .nullish(),
});

export const leverAdapter: JobSourceAdapter = {
  source: "lever",
  async fetchJobs(slug, companyName, options) {
    const out: NormalizedJob[] = [];
    const pageSize = 100;
    let skip = 0;
    while (skip < 1000) {
      const res = await fetchWithRetry(
        `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json&limit=${pageSize}&skip=${skip}`,
        {},
        { politeDelayMs: options?.politeDelayMs },
      );
      if (!res.ok) throw new Error(`Lever HTTP ${res.status} for ${slug}`);
      const rows = z.array(z.unknown()).parse(await res.json());
      for (const row of rows) {
        const parsed = leverPosting.safeParse(row);
        if (!parsed.success) continue;
        const p = parsed.data;
        const html = sanitizeJobHtml(p.description ?? "");
        const plain = (p.descriptionPlain || stripHtml(html)).slice(0, 12000);
        out.push({
          source: "lever",
          externalId: p.id,
          company: companyName,
          companySlug: slug,
          title: p.text,
          location: p.categories?.location ?? "",
          url: p.hostedUrl,
          description: plain,
          descriptionHtml: html,
          salaryMin: p.salaryRange?.min ?? null,
          salaryMax: p.salaryRange?.max ?? null,
          currency: p.salaryRange?.currency ?? null,
          postedAt: toValidDate(p.createdAt),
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
  async fetchJobs(slug, companyName, options) {
    const res = await fetchWithRetry(
      `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true`,
      {},
      { politeDelayMs: options?.politeDelayMs },
    );
    if (!res.ok) throw new Error(`Greenhouse HTTP ${res.status} for ${slug}`);
    const payload = (await res.json()) as {
      jobs?: {
        id: number;
        title: string;
        absolute_url: string;
        updated_at?: string;
        first_published?: string;
        location?: { name?: string };
        content?: string;
      }[];
    };
    return (payload.jobs ?? [])
      .filter((j) => j.absolute_url?.startsWith("https://"))
      .map((j) => {
        const html = sanitizeJobHtml(j.content ?? "");
        const plain = stripHtml(j.content ?? "").slice(0, 12000);
        return {
          source: "greenhouse",
          externalId: String(j.id),
          company: companyName,
          companySlug: slug,
          title: j.title,
          location: j.location?.name ?? "",
          url: j.absolute_url,
          description: plain,
          descriptionHtml: html,
          salaryMin: null,
          salaryMax: null,
          currency: null,
          postedAt: toValidDate(j.first_published ?? j.updated_at),
        };
      });
  },
};

export const ashbyAdapter: JobSourceAdapter = {
  source: "ashby",
  async fetchJobs(slug, companyName, options) {
    const res = await fetchWithRetry(
      `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`,
      {},
      { politeDelayMs: options?.politeDelayMs },
    );
    if (!res.ok) throw new Error(`Ashby HTTP ${res.status} for ${slug}`);
    const payload = (await res.json()) as {
      jobs?: {
        id: string;
        title: string;
        jobUrl: string;
        location?: string;
        publishedAt?: string;
        descriptionPlain?: string;
        descriptionHtml?: string;
      }[];
    };
    return (payload.jobs ?? [])
      .filter((j) => j.jobUrl?.startsWith("https://"))
      .map((j) => {
        const html = sanitizeJobHtml(j.descriptionHtml ?? "");
        const plain = (j.descriptionPlain || stripHtml(html)).slice(0, 12000);
        return {
          source: "ashby",
          externalId: j.id,
          company: companyName,
          companySlug: slug,
          title: j.title,
          location: j.location ?? "",
          url: j.jobUrl,
          description: plain,
          descriptionHtml: html,
          salaryMin: null,
          salaryMax: null,
          currency: null,
          postedAt: toValidDate(j.publishedAt),
        };
      });
  },
};

export const workableAdapter: JobSourceAdapter = {
  source: "workable",
  async fetchJobs(slug, companyName, options) {
    const res = await fetchWithRetry(
      `https://apply.workable.com/api/v3/accounts/${encodeURIComponent(slug)}/jobs`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "", location: [], department: [], worktype: [] }),
      },
      { politeDelayMs: options?.politeDelayMs },
    );
    if (!res.ok) throw new Error(`Workable HTTP ${res.status} for ${slug}`);
    const payload = (await res.json()) as {
      results?: { shortcode: string; title: string; published?: string; url?: string; location?: { city?: string } }[];
    };
    const jobs = payload.results ?? [];
    const out: NormalizedJob[] = [];
    for (const j of jobs) {
      const existing = options?.existingDescriptions?.get(j.shortcode);
      let description = existing?.description ?? "";
      let descriptionHtml = existing?.descriptionHtml ?? "";

      if (!description) {
        try {
          const detailRes = await fetchWithRetry(
            `https://apply.workable.com/api/v3/accounts/${encodeURIComponent(slug)}/jobs/${encodeURIComponent(j.shortcode)}`,
            {},
            { retries: 1, timeoutMs: 6000, politeDelayMs: options?.politeDelayMs },
          );
          if (detailRes.ok) {
            const detail = (await detailRes.json()) as {
              description?: string;
              requirements?: string[];
              benefits?: string[];
            };
            const combinedHtml = [
              detail.description ?? "",
              detail.requirements?.length ? `<h3>Requirements</h3><p>${detail.requirements.join(" ")}</p>` : "",
              detail.benefits?.length ? `<h3>Benefits</h3><p>${detail.benefits.join(" ")}</p>` : "",
            ].join("\n");
            descriptionHtml = sanitizeJobHtml(combinedHtml);
            description = stripHtml(combinedHtml).slice(0, 12000);
          }
        } catch {
          // Leave description empty if detail fetch fails; next ingest retries it.
        }
      }

      out.push({
        source: "workable",
        externalId: j.shortcode,
        company: companyName,
        companySlug: slug,
        title: j.title,
        location: j.location?.city ?? "",
        url: j.url || `https://apply.workable.com/${slug}/j/${j.shortcode}/`,
        description,
        descriptionHtml,
        salaryMin: null,
        salaryMax: null,
        currency: null,
        postedAt: toValidDate(j.published),
      });
    }
    return out;
  },
};

export const smartRecruitersAdapter: JobSourceAdapter = {
  source: "smartrecruiters",
  async fetchJobs(slug, companyName, options) {
    const res = await fetchWithRetry(
      `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(slug)}/postings?limit=100`,
      {},
      { politeDelayMs: options?.politeDelayMs },
    );
    if (!res.ok) throw new Error(`SmartRecruiters HTTP ${res.status} for ${slug}`);
    const payload = (await res.json()) as {
      content?: {
        id: string;
        name: string;
        releasedDate?: string;
        location?: { city?: string; country?: string };
      }[];
    };
    const jobs = payload.content ?? [];
    const out: NormalizedJob[] = [];
    for (const j of jobs) {
      const existing = options?.existingDescriptions?.get(j.id);
      let description = existing?.description ?? "";
      let descriptionHtml = existing?.descriptionHtml ?? "";

      if (!description) {
        try {
          const detailRes = await fetchWithRetry(
            `https://api.smartrecruiters.com/v1/companies/${encodeURIComponent(slug)}/postings/${encodeURIComponent(j.id)}`,
            {},
            { retries: 1, timeoutMs: 6000, politeDelayMs: options?.politeDelayMs },
          );
          if (detailRes.ok) {
            const detail = (await detailRes.json()) as {
              jobAd?: {
                sections?: Record<string, { title?: string; text?: string } | undefined>;
              };
            };
            const sections = Object.values(detail.jobAd?.sections ?? {}).filter(Boolean);
            const rawHtml = sections
              .map((s) => `${s?.title ? `<h3>${s.title}</h3>` : ""}${s?.text ?? ""}`)
              .join("\n");
            descriptionHtml = sanitizeJobHtml(rawHtml);
            description = stripHtml(rawHtml).slice(0, 12000);
          }
        } catch {
          // Leave description empty if detail fetch fails; next ingest retries it.
        }
      }

      const locParts = [j.location?.city, j.location?.country?.toUpperCase()].filter(Boolean);
      out.push({
        source: "smartrecruiters",
        externalId: j.id,
        company: companyName,
        companySlug: slug,
        title: j.name,
        location: locParts.join(", "),
        url: `https://jobs.smartrecruiters.com/${slug}/${j.id}`,
        description,
        descriptionHtml,
        salaryMin: null,
        salaryMax: null,
        currency: null,
        postedAt: toValidDate(j.releasedDate),
      });
    }
    return out;
  },
};

export const adapters: Record<JobSourceKind, JobSourceAdapter> = {
  lever: leverAdapter,
  greenhouse: greenhouseAdapter,
  ashby: ashbyAdapter,
  workable: workableAdapter,
  smartrecruiters: smartRecruitersAdapter,
};

export async function ensureJobSources() {
  await db.jobSource.createMany({
    data: CURATED_SOURCES.map((s) => ({
      source: s.source,
      slug: s.slug,
      name: s.name,
      country: s.country,
      active: true,
    })),
    skipDuplicates: true,
  });
}

export async function ingestJobs(options?: {
  limit?: number;
  offset?: number;
  politeDelayMs?: number;
  sourceSlugs?: string[];
}) {
  await ensureJobSources();

  const where = {
    active: true,
    ...(options?.sourceSlugs?.length ? { slug: { in: options.sourceSlugs } } : {}),
  };

  const sources = await db.jobSource.findMany({
    where,
    orderBy: [{ lastOkAt: "asc" }, { slug: "asc" }],
    skip: options?.offset ?? 0,
    take: options?.limit ?? CURATED_SOURCES.length,
  });

  let totalUpserted = 0;
  let totalClosed = 0;
  let sourcesOk = 0;
  let sourcesFailed = 0;

  for (const src of sources) {
    const adapter = adapters[src.source as JobSourceKind];
    if (!adapter) continue;

    const run = await db.ingestRun.create({
      data: { sourceSlug: src.slug, source: src.source },
      select: { id: true },
    });

    const now = new Date();
    try {
      let existingDescriptions: ExistingDescriptionMap | undefined;
      if (src.source === "workable" || src.source === "smartrecruiters") {
        const stored = await db.job.findMany({
          where: { source: src.source, companySlug: src.slug, description: { not: "" } },
          select: { externalId: true, description: true, descriptionHtml: true },
        });
        existingDescriptions = new Map(
          stored.map((j) => [j.externalId, { description: j.description, descriptionHtml: j.descriptionHtml }]),
        );
      }

      const rows = await adapter.fetchJobs(src.slug, src.name, {
        existingDescriptions,
        politeDelayMs: options?.politeDelayMs,
      });

      let upserted = 0;
      const seenIds: string[] = [];

      // Upsert in small sequential chunks so one malformed row never aborts the rest of the board.
      for (const job of rows) {
        try {
          const classified = classifyJob({
            title: job.title,
            location: job.location,
            description: job.description,
          });
          await db.job.upsert({
            where: { source_externalId: { source: job.source, externalId: job.externalId } },
            create: {
              ...job,
              country: classified.country !== "Global" ? classified.country : src.country,
              remote: classified.remote,
              seniority: classified.seniority,
              isFresher: classified.isFresher,
              employmentType: classified.employmentType,
              skills: classified.skills,
              firstSeen: now,
              lastSeen: now,
            },
            update: {
              company: job.company,
              companySlug: job.companySlug,
              title: job.title,
              location: job.location,
              country: classified.country !== "Global" ? classified.country : src.country,
              remote: classified.remote,
              seniority: classified.seniority,
              isFresher: classified.isFresher,
              employmentType: classified.employmentType,
              postedAt: job.postedAt,
              skills: classified.skills,
              description: job.description,
              descriptionHtml: job.descriptionHtml,
              salaryMin: job.salaryMin,
              salaryMax: job.salaryMax,
              currency: job.currency,
              lastSeen: now,
              closedAt: null,
            },
          });
          seenIds.push(job.externalId);
          upserted++;
        } catch {
          // Isolate per-job failure so remaining board rows still persist.
        }
      }

      let closed = 0;
      // Close missing jobs only after a full successful board fetch with fetched ids intact.
      if (rows.length > 0 && seenIds.length === rows.length) {
        const closeRes = await db.job.updateMany({
          where: {
            source: src.source,
            companySlug: src.slug,
            closedAt: null,
            externalId: { notIn: seenIds },
          },
          data: { closedAt: now },
        });
        closed = closeRes.count;
      }

      await db.$transaction([
        db.ingestRun.update({
          where: { id: run.id },
          data: {
            finishedAt: new Date(),
            fetched: rows.length,
            upserted,
            closed,
          },
        }),
        db.jobSource.update({
          where: { id: src.id },
          data: {
            lastOkAt: now,
            lastError: null,
            consecutiveFailures: 0,
          },
        }),
      ]);

      totalUpserted += upserted;
      totalClosed += closed;
      sourcesOk++;
    } catch (err) {
      const message = (err instanceof Error ? err.message : String(err)).slice(0, 400);
      const nextFailures = src.consecutiveFailures + 1;
      await db.$transaction([
        db.ingestRun.update({
          where: { id: run.id },
          data: {
            finishedAt: new Date(),
            error: message,
          },
        }),
        db.jobSource.update({
          where: { id: src.id },
          data: {
            consecutiveFailures: nextFailures,
            lastError: message,
            ...(nextFailures >= 5 ? { active: false } : {}),
          },
        }),
      ]);
      sourcesFailed++;
    }
  }

  return {
    sourcesProcessed: sources.length,
    sourcesOk,
    sourcesFailed,
    upserted: totalUpserted,
    closed: totalClosed,
  };
}
