import {db} from "@/lib/db";import {requireOwner} from "@/lib/auth";import {exportDocument} from "@/lib/export-document";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
 const userId=await requireOwner();const job=await db.application.findFirst({where:{userId,id:(await params).id}});if(!job)return new Response(null,{status:404});
 const format=new URL(request.url).searchParams.get("format");
 if(format==="ics"&&job.followUp){const date=job.followUp.replaceAll("-","");const summary=("Follow up with "+job.company).replace(/[\r\n]/g," ").replace(/[\\;,]/g,"\\$&");return new Response(["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ApplyPilot//EN","BEGIN:VEVENT","UID:"+job.id+"@applypilot","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,""),"DTSTART;VALUE=DATE:"+date,"SUMMARY:"+summary,"END:VEVENT","END:VCALENDAR",""].join("\r\n"),{headers:{"Content-Type":"text/calendar","Content-Disposition":"attachment; filename=follow-up.ics","Cache-Control":"private, no-store"}});}
 if(!job.letter||format==="ics")return new Response(null,{status:404});return exportDocument(job.letter,"Classic",format==="pdf","cover-letter");
}
