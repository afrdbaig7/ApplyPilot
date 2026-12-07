import Link from "next/link";

export const metadata = {
  title: "Fresher & First-Job Resume Hub — ApplyPilot",
  description:
    "Tools for graduates and first-time applicants: Education-first PDF template, free ATS readiness check, and entry-level ATS job listings.",
};

export default function FresherHubPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="text-base font-semibold tracking-tight text-foreground">
            ApplyPilot
          </Link>
          <nav className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link href="/jobs/fresher" className="hover:text-foreground">
              Fresher jobs
            </Link>
            <Link href="/agencies" className="hover:text-foreground">
              Agencies
            </Link>
            <Link href="/signup?next=workspace" className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
              Start free
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1040px] space-y-10 px-4 py-12 sm:px-6">
        <section>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            For Graduates, Interns &amp; First-Time Applicants
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Get your first engineering or analyst interview without padded claims
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            ApplyPilot ships a dedicated <strong>Fresher</strong> resume template that places Education, Projects, and
            Skills ahead of Experience in a clean single-column PDF sized to fit one page.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/#ats" className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground">
              Run free ATS check
            </Link>
            <Link href="/jobs/fresher" className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium hover:bg-muted">
              Browse fresher &amp; intern jobs
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <article className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold">1. Education &amp; Projects first</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Select the <strong>Fresher</strong> template inside Resume Studio so coursework, degrees, and hackathon
              or capstone projects appear at the top of your one-page PDF and DOCX exports.
            </p>
          </article>
          <article className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold">2. Verified requirement gaps</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Paste a campus or SDE-1 posting to see which skills your projects prove and which ones remain genuine gaps —
              ApplyPilot never invents numbers or employers.
            </p>
          </article>
          <article className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold">3. Entry-level board alerts</h2>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Filter <Link href="/jobs?fresher=1" className="underline">open ATS boards</Link> for new-grad, SDE-1,
              trainee, and internship listings and track every application in Kanban view.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
