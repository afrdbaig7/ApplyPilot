"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import {templates} from "@/lib/document-style";
import { statuses } from "@/lib/job-tools";

const title = z.string().trim().min(1).max(160);
const body = z.string().trim().min(1).max(50000);
const job = z.object({
  title, company: title, description: z.string().trim().max(30000),
  url: z.url().max(2048).refine(s => new URL(s).protocol === "https:", "Use an HTTPS job link."),
});
function activity(userId: string) {
  const day = new Date().toISOString().slice(0,10);
  return db.activity.upsert({ where: { userId_day: { userId, day } }, create: { userId, day }, update: {} });
}
export async function saveResume(form: FormData) {
  const userId = await requireOwner();
  const values = z.object({ title, body, template:z.enum(templates).default("Classic") }).safeParse(Object.fromEntries(form));
  if (!values.success) return "Enter a title and resume text (up to 50,000 characters).";
  await db.$transaction(async tx=>{
    const sourceVersionId=String(form.get("sourceVersionId")??"")||null;
    if(sourceVersionId) await tx.resume.findFirstOrThrow({where:{id:sourceVersionId,userId}});
    const tailoredForId=String(form.get("id")??"")||null;
    const version=await tx.resume.create({data:{userId,sourceVersionId,tailoredForId,...values.data}});
    if(form.get("id")) await tx.application.update({where:{id:String(form.get("id")),userId},data:{resumeId:version.id}});
    const day=new Date().toISOString().slice(0,10);
    await tx.activity.upsert({where:{userId_day:{userId,day}},create:{userId,day},update:{}});
  });
  revalidatePath("/workspace","layout");
  revalidatePath("/workspace");
  return "Resume version saved.";
}
export async function saveJob(form: FormData) {
  const userId = await requireOwner();
  const values = job.safeParse(Object.fromEntries(form));
  if (!values.success) return "Enter the employer, role and a valid HTTPS posting link.";
  const url = new URL(values.data.url);
  url.hash = "";
  const data = { ...values.data, url: url.href };
  await db.$transaction([db.application.upsert({
    where: { userId_url: { userId, url: data.url } }, create: { ...data, userId }, update: {},
  }), activity(userId)]);
  revalidatePath("/workspace");
  return "Posting saved to your tracker.";
}
export async function updateJob(form: FormData) {
  const userId = await requireOwner();
  const parsed = z.object({ id: z.string().max(64), status: z.enum(statuses), resumeId: z.string().max(64) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Choose a valid application and stage.";
  const { id, status, resumeId } = parsed.data;
  const result = await db.$transaction(async tx => {
    if (resumeId && !await tx.resume.findFirst({ where: { id: resumeId, userId } })) return false;
    const updated = await tx.application.updateMany({ where: { id, userId }, data: { status, resumeId: resumeId || null } });
    if (!updated.count) return false;
    const day = new Date().toISOString().slice(0,10);
    await tx.activity.upsert({ where: { userId_day: { userId, day } }, create: { userId, day }, update: {} });
    return true;
  });
  revalidatePath("/workspace");
  return result ? "Tracker updated." : "This entry is unavailable.";
}
