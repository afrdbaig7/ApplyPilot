import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { PrintButton } from "@/components/account-buttons";
export default async function ResumePage({params}:{params:Promise<{id:string}>}) {
  const userId=await requireOwner();
  const resume=await db.resume.findFirst({where:{id:(await params).id,userId}});
  if(!resume) notFound();
  return <main className="resume-page"><nav className="actions"><a href="/workspace">Back to workspace</a><PrintButton/><a href={"/workspace/resumes/"+resume.id+"/download?format=pdf"}>Download PDF</a><a href={"/workspace/resumes/"+resume.id+"/download"}>Download Word</a></nav><article style={{fontFamily:resume.template==="Modern"?"Arial, sans-serif":"Georgia, serif"}}>{resume.body}</article></main>;
}
