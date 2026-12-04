import {db} from "@/lib/db";
import {requireOwner} from "@/lib/auth";
import {notFound} from "next/navigation";
import {ApplicationKit} from "@/components/application-kit";
export default async function Application({params}:{params:Promise<{id:string}>}){
 const userId=await requireOwner();const id=(await params).id;
 const [job,resumes,achievements]=await Promise.all([db.application.findFirst({where:{userId,id},include:{history:{orderBy:{at:"asc"}},answers:true}}),db.resume.findMany({where:{userId},orderBy:{createdAt:"desc"}}),db.achievement.findMany({where:{userId}})]);
 if(!job)notFound();
 return <main className="work-shell"><header className="work-nav"><a href="/workspace">← Workspace</a>{job.company}</header><div className="work-intro"><h1>{job.title}</h1></div><ApplicationKit job={job} versions={resumes} achievements={achievements.map(a=>a.statement)} model={Boolean(process.env.MODEL_BASE_URL&&process.env.MODEL_NAME)}/></main>;
}
