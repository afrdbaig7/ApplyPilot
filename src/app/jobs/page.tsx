import Link from "next/link";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { getJobFacets, searchJobs } from "@/lib/job-search";
import { JobFeed } from "@/components/job-feed";

export const metadata = {
  title: "Jobs — ApplyPilot",
  description: "Search active software, data, and fresher jobs synced directly from public company ATS boards.",
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const pick = (key: string) => {
    const val = sp[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const q = pick("q") ?? "";
  const country = pick("country") ?? "all";
  const remote = pick("remote") === "1" || pick("remote") === "true";
  const fresher = pick("fresher") === "1" || pick("fresher") === "true";
  const company = pick("company") ?? "";
  const daysRaw = Number(pick("days") || "0");
  const days = Number.isFinite(daysRaw) && daysRaw > 0 ? daysRaw : 0;
  const sort = pick("sort") === "match" ? "match" : "recent";

  const userId = await getSessionUserId();

  let resumeBody: string | null = null;
  let savedUrls: string[] = [];
  let savedSearches: {
    id: string;
    query: string;
    country: string;
    remote: boolean;
    fresher: boolean;
    frequency: string;
  }[] = [];

  if (userId) {
    const [latestResume, apps, searches] = await Promise.all([
      db.resume.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { body: true },
      }),
      db.application.findMany({
        where: { userId, archived: false },
        select: { url: true },
      }),
      db.savedSearch.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { id: true, query: true, country: true, remote: true, fresher: true, frequency: true },
      }),
    ]);
    resumeBody = latestResume?.body ?? null;
    savedUrls = apps.map((a) => a.url);
    savedSearches = searches;
  }

  const [results, facets] = await Promise.all([
    searchJobs({
      q,
      country,
      remote,
      fresher,
      company: company || undefined,
      days: days || undefined,
      sort: sort === "match" && resumeBody ? "match" : "recent",
      limit: 25,
      resumeBody,
    }),
    getJobFacets(),
  ]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-base font-semibold tracking-tight text-foreground">
              ApplyPilot
            </Link>
            <nav className="flex items-center gap-4 text-sm text-muted-foreground">
              <Link href="/jobs" className="font-medium text-foreground">
                Jobs
              </Link>
              <Link href="/jobs/fresher" className="hover:text-foreground">
                Fresher
              </Link>
              {userId && (
                <Link href="/workspace" className="hover:text-foreground">
                  Workspace
                </Link>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            {userId ? (
              <Link href="/workspace" className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
                My workspace
              </Link>
            ) : (
              <>
                <Link href="/login?next=jobs" className="text-muted-foreground hover:text-foreground">
                  Log in
                </Link>
                <Link href="/signup?next=jobs" className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <JobFeed
        initialJobs={results.jobs}
        initialCursor={results.nextCursor}
        facets={facets}
        initialFilters={{
          q,
          country,
          remote,
          fresher,
          company,
          days,
          sort: sort === "match" && resumeBody ? "match" : "recent",
        }}
        signedIn={Boolean(userId)}
        hasResume={Boolean(resumeBody)}
        initialSavedUrls={savedUrls}
        initialSavedSearches={savedSearches}
      />
    </div>
  );
}
