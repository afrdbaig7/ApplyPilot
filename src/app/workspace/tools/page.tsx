import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { AtsChecker } from "@/components/site/ats-checker";

export default async function Tools({
  searchParams,
}: {
  searchParams: Promise<{ resume?: string; job?: string }>;
}) {
  const userId = await requireOwner();
  const { resume, job } = await searchParams;
  const [version, posting] = await Promise.all([
    resume ? db.resume.findFirst({ where: { userId, id: resume } }) : null,
    job ? db.application.findFirst({ where: { userId, id: job } }) : null,
  ]);
  if ((resume && !version) || (job && !posting)) notFound();

  return (
    <main>
      <div className="work-shell work-nav">
        <a href="/workspace">← Back to workspace</a>
        <strong>{version?.title ?? posting?.title ?? "ATS readiness checker"}</strong>
      </div>
      <AtsChecker initialText={version?.body} initialJd={posting?.description} />
    </main>
  );
}
