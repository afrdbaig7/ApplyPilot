import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { exportDocument } from "@/lib/export-document";
import { maybeRewardReferral } from "@/lib/referrals";
import { safeExportFilename } from "@/lib/resume-model";
import { FUNNEL_EVENTS, trackActivationIfEligible, trackEvent } from "@/lib/telemetry";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireOwner();
  const [resume, user] = await Promise.all([
    db.resume.findFirst({ where: { id: (await params).id, userId } }),
    db.user.findUnique({ where: { id: userId }, select: { name: true } }),
  ]);
  if (!resume) return new Response(null, { status: 404 });
  const filename = safeExportFilename(user?.name, resume.title);
  const format = new URL(request.url).searchParams.get("format") === "pdf" ? "pdf" : "docx";
  await maybeRewardReferral(userId).catch(() => {});
  await trackEvent(userId, FUNNEL_EVENTS.EXPORT_DOWNLOADED, { format, tailored: Boolean(resume.tailoredForId) });
  if (resume.tailoredForId) {
    await trackActivationIfEligible(userId, "tailored_export");
  }
  return exportDocument(
    resume.body,
    resume.template,
    format === "pdf",
    filename
  );
}
