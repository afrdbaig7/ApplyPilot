import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { AtsChecker } from "@/components/site/ats-checker";
import { GhostDetector } from "@/components/site/ghost-detector";
import { InterviewCopilot } from "@/components/site/interview-copilot";
export default async function Tools({searchParams}:{searchParams:Promise<{resume?:string; job?:string}>}) {
  const userId=await requireOwner();
  const {resume,job}=await searchParams;
  const [version,posting]=await Promise.all([
    resume ? db.resume.findFirst({where:{userId,id:resume}}) : null,
    job ? db.application.findFirst({where:{userId,id:job}}) : null,
  ]);
  if ((resume && !version)||(job && !posting)) notFound();
  return <main><div className="work-shell work-nav"><a href="/workspace">← Back to workspace</a><strong>{version?.title ?? posting?.title}</strong></div>
    {!resume && !job && <><AtsChecker/><GhostDetector/><InterviewCopilot/></>}{version && <AtsChecker initialText={version.body}/>}
    {posting && <><GhostDetector initialText={posting.description}/><InterviewCopilot initialText={posting.description}/></>}
  </main>;
}
