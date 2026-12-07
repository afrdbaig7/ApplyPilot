"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  Building2,
  ExternalLink,
  Filter,
  MapPin,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { PublicJobCard } from "@/lib/job-search";
import { createSavedSearch, deleteSavedSearch, saveJobToTracker } from "@/app/jobs/actions";

export type SavedSearchItem = {
  id: string;
  query: string;
  country: string;
  remote: boolean;
  fresher: boolean;
  frequency: string;
};

type Facets = {
  openCount: number;
  fresherCount: number;
  countries: { country: string; count: number }[];
};

type InitialFilters = {
  q: string;
  country: string;
  remote: boolean;
  fresher: boolean;
  company: string;
  days: number;
  sort: "recent" | "match";
};

type Props = {
  initialJobs: PublicJobCard[];
  initialCursor: string | null;
  facets: Facets;
  initialFilters: InitialFilters;
  signedIn: boolean;
  hasResume: boolean;
  initialSavedUrls: string[];
  initialSavedSearches: SavedSearchItem[];
};

export function JobFeed({
  initialJobs,
  initialCursor,
  facets,
  initialFilters,
  signedIn,
  hasResume,
  initialSavedUrls,
  initialSavedSearches,
}: Props) {
  const router = useRouter();
  const [jobs, setJobs] = React.useState<PublicJobCard[]>(initialJobs);
  const [cursor, setCursor] = React.useState<string | null>(initialCursor);
  const [selectedId, setSelectedId] = React.useState<string | null>(initialJobs[0]?.id ?? null);

  const [q, setQ] = React.useState(initialFilters.q);
  const [country, setCountry] = React.useState(initialFilters.country);
  const [remote, setRemote] = React.useState(initialFilters.remote);
  const [fresher, setFresher] = React.useState(initialFilters.fresher);
  const [days, setDays] = React.useState(initialFilters.days);
  const [sort, setSort] = React.useState<"recent" | "match">(initialFilters.sort);

  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [savedUrls, setSavedUrls] = React.useState<Set<string>>(() => new Set(initialSavedUrls));
  const [savingUrl, setSavingUrl] = React.useState<string | null>(null);
  const [savedSearches, setSavedSearches] = React.useState<SavedSearchItem[]>(initialSavedSearches);
  const [alertStatus, setAlertStatus] = React.useState<string>("");

  React.useEffect(() => {
    setJobs(initialJobs);
    setCursor(initialCursor);
    setSelectedId((prev) =>
      prev && initialJobs.some((j) => j.id === prev) ? prev : (initialJobs[0]?.id ?? null),
    );
  }, [initialJobs, initialCursor]);

  const selected = jobs.find((j) => j.id === selectedId) ?? jobs[0] ?? null;

  function buildSearchParams(next: Partial<InitialFilters>, nextCursor?: string | null) {
    const sp = new URLSearchParams();
    const nq = (next.q ?? q).trim();
    const ncountry = next.country ?? country;
    const nremote = next.remote ?? remote;
    const nfresher = next.fresher ?? fresher;
    const ncompany = next.company ?? initialFilters.company;
    const ndays = next.days ?? days;
    const nsort = next.sort ?? sort;

    if (nq) sp.set("q", nq);
    if (ncountry && ncountry !== "all") sp.set("country", ncountry);
    if (nremote) sp.set("remote", "1");
    if (nfresher) sp.set("fresher", "1");
    if (ncompany) sp.set("company", ncompany);
    if (ndays > 0) sp.set("days", String(ndays));
    if (nsort === "match") sp.set("sort", "match");
    if (nextCursor) sp.set("cursor", nextCursor);
    return sp;
  }

  async function applyFilters(overrides: Partial<InitialFilters>) {
    const sp = buildSearchParams(overrides, null);
    const qs = sp.toString();
    router.replace(qs ? `/jobs?${qs}` : "/jobs", { scroll: false });

    setLoading(true);
    try {
      const res = await fetch(`/api/jobs${qs ? `?${qs}` : ""}`);
      if (res.ok) {
        const data = (await res.json()) as {
          jobs: PublicJobCard[];
          nextCursor: string | null;
          savedUrls?: string[];
        };
        setJobs(data.jobs);
        setCursor(data.nextCursor);
        setSelectedId(data.jobs[0]?.id ?? null);
        if (data.savedUrls) setSavedUrls(new Set(data.savedUrls));
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const sp = buildSearchParams({}, cursor);
      const res = await fetch(`/api/jobs?${sp.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { jobs: PublicJobCard[]; nextCursor: string | null };
        setJobs((prev) => [...prev, ...data.jobs]);
        setCursor(data.nextCursor);
      }
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleSaveJob(job: PublicJobCard) {
    if (!signedIn) {
      router.push("/login?next=jobs");
      return;
    }
    setSavingUrl(job.url);
    try {
      const res = await saveJobToTracker({
        title: job.title,
        company: job.company,
        url: job.url,
        description: job.description,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        currency: job.currency,
      });
      if (res.ok) {
        setSavedUrls((prev) => {
          const next = new Set(prev);
          next.add(job.url);
          return next;
        });
      }
    } finally {
      setSavingUrl(null);
    }
  }

  async function handleSaveSearch() {
    if (!signedIn) {
      router.push("/login?next=jobs");
      return;
    }
    setAlertStatus("");
    const res = await createSavedSearch({ query: q, country, remote, fresher });
    if (!res.ok) {
      setAlertStatus(res.error);
      return;
    }
    setSavedSearches((prev) => [res.savedSearch, ...prev]);
    setAlertStatus("Weekly email digest saved.");
  }

  async function handleDeleteSavedSearch(id: string) {
    await deleteSavedSearch(id);
    setSavedSearches((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            Public ATS Job Feed
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Open roles from company boards
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {facets.openCount > 0
              ? `${facets.openCount} active postings synced from public Greenhouse, Lever, Ashby, Workable, and SmartRecruiters boards (${facets.fresherCount} fresher & intern roles).`
              : "Synced directly from employer ATS boards. Run the jobs cron or seed boards to populate postings."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/jobs/fresher"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted"
          >
            Fresher &amp; Intern hub
          </Link>
          {signedIn ? (
            <Link
              href="/workspace#tracker"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
            >
              Open tracker
            </Link>
          ) : (
            <Link
              href="/signup?next=jobs"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
            >
              Sign up to match resume
            </Link>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void applyFilters({ q });
        }}
        className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm"
      >
        <div className="grid gap-3 md:grid-cols-[1.6fr_0.8fr_0.7fr_auto]">
          <label className="relative flex items-center">
            <Search size={16} className="pointer-events-none absolute left-3 text-muted-foreground" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, skill, or company (e.g. React, Python, Bengaluru)..."
              aria-label="Search jobs"
              className="w-full rounded-xl border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
            />
          </label>

          <select
            aria-label="Filter by country"
            value={country}
            onChange={(e) => {
              const val = e.target.value;
              setCountry(val);
              void applyFilters({ country: val });
            }}
            className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="all">All countries</option>
            {facets.countries.map((c) => (
              <option key={c.country} value={c.country}>
                {c.country} ({c.count})
              </option>
            ))}
          </select>

          <select
            aria-label="Sort jobs"
            value={sort}
            onChange={(e) => {
              const val = e.target.value === "match" ? "match" : "recent";
              setSort(val);
              void applyFilters({ sort: val });
            }}
            className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
          >
            <option value="recent">Most recent</option>
            <option value="match" disabled={!signedIn || !hasResume}>
              {signedIn && hasResume ? "Best match to resume" : "Best match (add resume first)"}
            </option>
          </select>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            <Filter size={14} />
            {loading ? "Filtering..." : "Search"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !remote;
                setRemote(next);
                void applyFilters({ remote: next });
              }}
              aria-pressed={remote}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                remote
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              Remote only
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !fresher;
                setFresher(next);
                void applyFilters({ fresher: next });
              }}
              aria-pressed={fresher}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                fresher
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:text-foreground"
              }`}
            >
              Fresher &amp; Intern
            </button>
            {[0, 7, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDays(d);
                  void applyFilters({ days: d });
                }}
                aria-pressed={days === d}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  days === d
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {d === 0 ? "Any date" : `Last ${d}d`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleSaveSearch()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Bell size={13} />
            Save weekly alert
          </button>
        </div>

        {alertStatus && (
          <p className="mt-2 text-xs font-medium text-emerald-700" role="status">
            {alertStatus}
          </p>
        )}

        {savedSearches.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
            <span className="text-xs text-muted-foreground">Your alerts:</span>
            {savedSearches.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs"
              >
                <span>
                  {s.query || "All roles"}
                  {s.country ? ` · ${s.country}` : ""}
                  {s.remote ? " · Remote" : ""}
                  {s.fresher ? " · Fresher" : ""}
                </span>
                <button
                  type="button"
                  aria-label="Delete saved search alert"
                  onClick={() => void handleDeleteSavedSearch(s.id)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </form>

      {/* Main Master-Detail List */}
      {jobs.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <h2 className="text-lg font-semibold text-foreground">No matching jobs right now</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Try clearing some filters or broadening your query. You can also save a posting URL manually inside your
            workspace tracker.
          </p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setCountry("all");
              setRemote(false);
              setFresher(false);
              setDays(0);
              setSort("recent");
              void applyFilters({ q: "", country: "all", remote: false, fresher: false, days: 0, sort: "recent" });
            }}
            className="mt-4 rounded-full border border-border px-4 py-2 text-xs font-medium hover:bg-muted"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          {/* List column */}
          <div className="space-y-3">
            {jobs.map((job) => {
              const isSelected = selected?.id === job.id;
              const isSaved = savedUrls.has(job.url);
              return (
                <article
                  key={job.id}
                  onClick={() => setSelectedId(job.id)}
                  className={`cursor-pointer rounded-2xl border p-4 transition ${
                    isSelected
                      ? "border-primary bg-card shadow-sm ring-1 ring-primary/30"
                      : "border-border bg-card hover:border-foreground/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-foreground">{job.title}</h2>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 font-medium text-foreground/85">
                          <Building2 size={12} />
                          {job.company}
                        </span>
                        {job.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} />
                            {job.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleSaveJob(job);
                      }}
                      disabled={savingUrl === job.url}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                        isSaved
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : "border-border bg-background text-foreground hover:bg-muted"
                      }`}
                    >
                      {isSaved ? <BookmarkCheck size={13} /> : <Bookmark size={13} />}
                      {isSaved ? "Saved" : savingUrl === job.url ? "Saving..." : "Save"}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {job.isFresher && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                        Fresher / Intern
                      </span>
                    )}
                    {job.remote && (
                      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-medium text-sky-900">
                        Remote
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground">
                      {job.country}
                    </span>
                    {job.matchScore !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900">
                        <Sparkles size={11} />
                        {job.matchScore}% match · {job.matchReason}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}

            {cursor && (
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="w-full rounded-xl border border-border bg-card py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-60"
              >
                {loadingMore ? "Loading..." : "Load more jobs"}
              </button>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <aside className="lg:sticky lg:top-6 lg:self-start rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="border-b border-border pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                      {selected.source} · {selected.seniority} · {selected.employmentType}
                    </p>
                    <h2 className="mt-1 text-2xl font-semibold text-foreground">{selected.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selected.company} {selected.location ? `· ${selected.location}` : ""}
                    </p>
                  </div>
                </div>

                {selected.matchReason && (
                  <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                    Resume fit ({selected.matchScore}%): {selected.matchReason}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={selected.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground"
                  >
                    Apply on {selected.company} <ExternalLink size={13} />
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleSaveJob(selected)}
                    disabled={savingUrl === selected.url}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    {savedUrls.has(selected.url) ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                    {savedUrls.has(selected.url) ? "Saved to tracker" : "Save to tracker"}
                  </button>
                  {selected.companySlug && (
                    <Link
                      href={`/jobs/company/${encodeURIComponent(selected.companySlug)}`}
                      className="inline-flex items-center rounded-full border border-border px-3.5 py-2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      All {selected.company} jobs
                    </Link>
                  )}
                </div>

                {selected.skills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {selected.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-foreground/85"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 max-h-[540px] overflow-y-auto pr-1 text-sm leading-relaxed text-foreground/85">
                {selected.descriptionHtml ? (
                  <div
                    className="space-y-3 [&_h3]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1"
                    dangerouslySetInnerHTML={{ __html: selected.descriptionHtml }}
                  />
                ) : selected.description ? (
                  <p className="whitespace-pre-line">{selected.description}</p>
                ) : (
                  <p className="text-muted-foreground">
                    Open the employer apply page to read the full posting description.
                  </p>
                )}
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
