import { DesignEditor } from "@/components/design-editor";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { streak } from "@/lib/job-tools";
import { Logo } from "@/components/site/logo";
import { ResumeEditor } from "@/components/resume-editor";
import { TrackerBoard } from "@/components/tracker-board";
import { Logout } from "@/components/account-buttons";

export const metadata = { title: "Workspace — ApplyPilot" };

export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const userId = await requireOwner();
  const pageNum = Math.max(1, Number((await searchParams).page || "1") || 1);
  const pageSize = 25;

  const [user, resumes, totalJobs, jobs, days, draft, latestWithWord] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { timezone: true, emailVerified: true, plan: true } }),
    db.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: pageSize,
      select: { id: true, title: true, body: true, template: true, tailoredForId: true },
    }),
    db.application.count({ where: { userId } }),
    db.application.findMany({
      include: { history: true },
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: (pageNum - 1) * pageSize,
      take: pageSize,
    }),
    db.activity.findMany({ where: { userId }, select: { day: true } }),
    db.resumeDraft.findUnique({ where: { userId } }),
    db.resume.findFirst({
      where: { userId, originalDocx: { not: null } },
      orderBy: { createdAt: "desc" },
      select: { originalName: true, originalDocx: true },
    }),
  ]);

  const savedDesign =
    latestWithWord?.originalDocx && latestWithWord.originalName
      ? {
          name: latestWithWord.originalName,
          bytesBase64: Buffer.from(latestWithWord.originalDocx).toString("base64"),
        }
      : null;

  const onboardingSteps = [
    { label: "Upload or save your first resume", done: resumes.length > 0, href: "#resumes" },
    { label: "Track your first job posting", done: totalJobs > 0, href: "#tracker" },
    { label: "Save a tailored resume version", done: resumes.some((r) => Boolean(r.tailoredForId)), href: "#tracker" },
    { label: "Move an application beyond Saved", done: jobs.some((j) => j.status !== "Saved"), href: "#tracker" },
  ];
  const showOnboarding = onboardingSteps.some((s) => !s.done);
  const totalPages = Math.max(1, Math.ceil(totalJobs / pageSize));
  const tz = user?.timezone || "UTC";

  return (
    <main className="work-shell">
      <header className="work-nav">
        <a href="/">
          <Logo />
        </a>
        <div className="actions">
          <a href="/workspace/account">Account &amp; Billing</a>
          <a href="/contact">Support</a>
          <Logout />
        </div>
      </header>

      <div className="work-intro">
        <h1>Your workspace</h1>
        <p>
          {totalJobs} tracked postings · {resumes.length} resume versions ·{" "}
          {streak(days.map((d) => d.day), new Date(), tz)} day activity streak ({tz})
        </p>
        {user && !user.emailVerified && (
          <p>
            <small>
              Email unverified — <a href="/workspace/account">verify your address</a> to protect Google sign-in and
              enable reminders.
            </small>
          </p>
        )}
      </div>

      <nav className="work-links">
        <a href="#resumes">Resumes</a>
        <a href="#tracker">Applications</a>
        <a href="#compare">Compare versions</a>
        <a href="/workspace/tools#ats">ATS readiness</a>
        <a href="/workspace/tools#ghost">Posting review</a>
        <a href="/workspace/account">Account</a>
      </nav>

      {showOnboarding && (
        <section className="work-card" aria-label="Getting started">
          <h2>Getting started checklist</h2>
          <div className="onboarding-grid">
            {onboardingSteps.map((step) => (
              <a key={step.label} href={step.href} className="onboarding-item">
                <span>{step.done ? "✓" : "○"}</span> <span>{step.label}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <div className="work-grid">
        <div>
          <ResumeEditor
            draft={draft}
            versions={resumes}
            postings={jobs.map((j) => ({ id: j.id, title: j.title, description: j.description }))}
          />
          <DesignEditor
            versions={resumes}
            savedDesign={savedDesign}
            clientId={process.env.GOOGLE_CLIENT_ID ?? ""}
            apiKey={process.env.GOOGLE_PICKER_API_KEY ?? ""}
            project={process.env.GOOGLE_PROJECT_NUMBER ?? ""}
          />
          <section id="compare" className="work-card">
            <h2>Resume comparison</h2>
            <p>Applications that reached each stage while using this version.</p>
            {resumes.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Version</th>
                    <th>Sent¹</th>
                    <th>Interview</th>
                    <th>Offer</th>
                  </tr>
                </thead>
                <tbody>
                  {resumes.map((r) => {
                    const tracked = jobs.filter((j) =>
                      j.history.some((e) => e.resumeId === r.id && e.stage !== "Saved")
                    );
                    return (
                      <tr key={r.id}>
                        <td>{r.title}</td>
                        <td>{tracked.length}</td>
                        <td>
                          {tracked.filter((j) => j.history.some((e) => e.resumeId === r.id && e.stage === "Interview")).length}
                        </td>
                        <td>
                          {tracked.filter((j) => j.history.some((e) => e.resumeId === r.id && e.stage === "Offer")).length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p>Save a resume version to start comparing outcomes.</p>
            )}
            <small>¹ Includes all entries you moved beyond Saved.</small>
          </section>
          <section className="work-card">
            <h2>Application autofill</h2>
            <p>
              Download and extract the extension. In Chrome, open Extensions, enable Developer mode, and choose Load
              unpacked. Open an employer form and select Fill this page to enter your contact details, employment
              profile and saved answers.
            </p>
            <a href="/applypilot-form-filler.zip" download>
              Download Chrome extension
            </a>
          </section>
        </div>

        <div>
          <TrackerBoard
            initialJobs={jobs.map((j) => ({
              id: j.id,
              title: j.title,
              company: j.company,
              url: j.url,
              description: j.description,
              status: j.status,
              resumeId: j.resumeId,
              followUp: j.followUp,
              archived: j.archived,
              notes: j.notes,
              createdAt: j.createdAt.toISOString(),
            }))}
            resumes={resumes.map((r) => ({ id: r.id, title: r.title }))}
          />
          {totalPages > 1 && (
            <nav className="work-links" aria-label="Application pages">
              {pageNum > 1 && <a href={`/workspace?page=${pageNum - 1}`}>← Previous page</a>}
              <span>
                Page {pageNum} of {totalPages}
              </span>
              {pageNum < totalPages && <a href={`/workspace?page=${pageNum + 1}`}>Next page →</a>}
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
