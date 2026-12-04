import { db } from "@/lib/db";
import { requireOwner } from "@/lib/auth";
import { exportDocument } from "@/lib/export-document";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
  const userId=await requireOwner();
  const resume=await db.resume.findFirst({where:{id:(await params).id,userId}});
  if(!resume) return new Response(null,{status:404});
  return exportDocument(resume.body,resume.template,new URL(request.url).searchParams.get("format")==="pdf","resume");
}
