import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { notFound } from "next/navigation";
import { activeModelLabel, isModelConfigured } from "@/lib/model-client";
import { ApplicationKit } from "@/components/application-kit";

export default async function Application({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; followup?: string }>;
}) {
  const userId = await requireOwner();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [user, job, resumes, achievements] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { modelConsentAt: true } }),
    db.application.findFirst({ where: { userId, id }, include: { history: { orderBy: { at: "asc" } } } }),
    db.resume.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    db.achievement.findMany({ where: { userId } }),
  ]);
  if (!job) notFound();

  return (
    <main className="work-shell">
      <header className="work-nav">
        <a href="/workspace">← Workspace</a>
        {job.company}
      </header>
      <div className="work-intro">
        <h1>{job.title}</h1>
      </div>
      <ApplicationKit
        job={job}
        versions={resumes}
        achievements={achievements.map((a) => a.statement)}
        model={isModelConfigured()}
        modelProviderLabel={activeModelLabel()}
        initialConsentAt={user?.modelConsentAt?.toISOString() ?? null}
        initialOutreachMode={query.followup === "1" ? "follow_up" : query.tab === "outreach" ? "recruiter_note" : undefined}
      />
    </main>
  );
}
