import Link from "next/link";
import type { PublicJobCard } from "@/lib/job-search";

export function PublicJobBoard({
  heading,
  subheading,
  jobs,
  browseHref,
}: {
  heading: string;
  subheading: string;
  jobs: PublicJobCard[];
  browseHref: string;
}) {
  const jsonLd = jobs.slice(0, 25).map((job) => ({
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description || `${job.title} at ${job.company}`,
    datePosted: job.postedAt.slice(0, 10),
    employmentType: job.employmentType.toUpperCase().replace("-", "_"),
    hiringOrganization: {
      "@type": "Organization",
      name: job.company,
    },
    ...(job.remote ? { jobLocationType: "TELECOMMUTE" } : {}),
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.location || job.country,
        addressCountry: job.country,
      },
    },
    url: job.url,
  }));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="text-base font-semibold tracking-tight text-foreground">
              ApplyPilot
            </Link>
            <nav className="flex items-center gap-4 text-sm text-muted-foreground">
              <Link href="/jobs" className="hover:text-foreground">
                All jobs
              </Link>
              <Link href="/jobs/fresher" className="hover:text-foreground">
                Fresher &amp; Intern
              </Link>
            </nav>
          </div>
          <Link
            href={browseHref}
            className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground"
          >
            Filter &amp; match resume
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{heading}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subheading}</p>

        {jobs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">No active openings match right now.</p>
            <Link href="/jobs" className="mt-3 inline-block text-sm font-medium underline">
              Browse all synced jobs
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-3">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <h2 className="text-base font-semibold text-foreground">{job.title}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {job.company} · {job.location || job.country} · {job.employmentType}
                  </p>
                  {job.skills.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {job.skills.slice(0, 6).map((skill) => (
                        <span key={skill} className="rounded bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/jobs?q=${encodeURIComponent(job.title)}`}
                    className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium hover:bg-muted"
                  >
                    Compare fit
                  </Link>
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground"
                  >
                    Apply
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}

        {jsonLd.length > 0 && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
            }}
          />
        )}
      </main>
    </div>
  );
}
