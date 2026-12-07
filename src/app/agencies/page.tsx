import Link from "next/link";
import { CURATED_AGENCIES, listStaffingFirms } from "@/lib/agencies";

export const metadata = {
  title: "Staffing & Recruiting Directory — ApplyPilot",
  description:
    "Company-level directory of vetted technology staffing and recruiting firms with public source links and verification dates.",
};

export default async function AgenciesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; region?: string; specialty?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const region = sp.region ?? "all";
  const specialty = sp.specialty ?? "all";

  const firms = await listStaffingFirms({ q, region, specialty });
  const allRegions = [...new Set(CURATED_AGENCIES.flatMap((f) => f.regions))].sort();
  const allSpecialties = [...new Set(CURATED_AGENCIES.flatMap((f) => f.specialties))].sort();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-base font-semibold tracking-tight text-foreground">
              ApplyPilot
            </Link>
            <nav className="flex items-center gap-4 text-sm text-muted-foreground">
              <Link href="/jobs" className="hover:text-foreground">
                Jobs
              </Link>
              <Link href="/agencies" className="font-medium text-foreground">
                Agencies
              </Link>
              <Link href="/fresher" className="hover:text-foreground">
                Fresher hub
              </Link>
            </nav>
          </div>
          <Link href="/workspace" className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
            Open workspace
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          Curated Company Directory
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Technology staffing &amp; recruiting firms
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Company-level directory compiled manually from each firm&apos;s own public website. Zero personal emails or
          scraped individual recruiter contacts. We remove or correct any listing on request.
        </p>

        <form method="GET" action="/agencies" className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-[1.3fr_0.8fr_0.8fr_auto]">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Filter by firm name..."
            aria-label="Filter agencies by name"
            className="rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
          <select name="region" defaultValue={region} aria-label="Filter by region" className="rounded-xl border border-input bg-background px-3 py-2 text-sm">
            <option value="all">All regions</option>
            {allRegions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select name="specialty" defaultValue={specialty} aria-label="Filter by specialty" className="rounded-xl border border-input bg-background px-3 py-2 text-sm">
            <option value="all">All specialties</option>
            {allSpecialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Filter
          </button>
        </form>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {firms.map((firm) => (
            <article key={firm.id} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
              <div>
                <h2 className="text-base font-semibold text-foreground">{firm.name}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Regions: {firm.regions.join(", ")}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {firm.specialties.map((spTag) => (
                    <span key={spTag} className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      {spTag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 border-t border-border pt-3 text-xs">
                <p className="text-muted-foreground">
                  Verified {firm.verifiedAt.toISOString().slice(0, 10)} ·{" "}
                  <a href={firm.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
                    Public source
                  </a>
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <a href={firm.website} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">
                    Visit website
                  </a>
                  <Link
                    href={`/contact?subject=${encodeURIComponent(`Directory removal / update request: ${firm.name}`)}`}
                    className="text-muted-foreground underline hover:text-foreground"
                  >
                    Report a problem
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
