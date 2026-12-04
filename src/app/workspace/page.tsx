import {DesignEditor} from "@/components/design-editor";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { statuses, streak } from "@/lib/job-tools";
import { Logo } from "@/components/site/logo";
import { JobFeed } from "@/components/job-feed";
import { ResumeEditor } from "@/components/resume-editor";
import { TaskForm } from "@/components/task-form";
import { Logout } from "@/components/account-buttons";
import { saveJob, updateJob } from "./actions";
export default async function Workspace(){
  const userId=await requireOwner();
  const [resumes, jobs, days, draft] = await Promise.all([
    db.resume.findMany({where:{userId},orderBy:{createdAt:"desc"},select:{id:true,title:true,body:true}}),
    db.application.findMany({include:{history:true},where:{userId},orderBy:{createdAt:"desc"}}),
    db.activity.findMany({where:{userId},select:{day:true}}),
    db.resumeDraft.findUnique({where:{userId}}),
  ]);
  return <main className="work-shell"><header className="work-nav"><a href="/"><Logo/></a><Logout/></header>
    <div className="work-intro"><h1>Your workspace</h1><p>{jobs.length} tracked postings · {resumes.length} resume versions · {streak(days.map(d=>d.day))} day activity streak (UTC)</p></div>
    <nav className="work-links"><a href="#resumes">Resumes</a><a href="#tracker">Applications</a><a href="#jobs">Job search</a><a href="#compare">Compare versions</a><a href="/workspace/tools#ats">ATS checker</a><a href="/workspace/tools#interview">Interview practice</a><a href="/workspace/tools#ghost">Posting review</a></nav>
    <div className="work-grid"><div><ResumeEditor draft={draft} versions={resumes} postings={jobs.map(j=>({id:j.id,title:j.title,description:j.description}))}/>
    <DesignEditor versions={resumes} clientId={process.env.GOOGLE_CLIENT_ID??""} apiKey={process.env.GOOGLE_PICKER_API_KEY??""} project={process.env.GOOGLE_PROJECT_NUMBER??""}/>
    <section id="compare" className="work-card"><h2>Resume comparison</h2><p>Applications that reached each stage while using this version.</p>
      {resumes.length ? <table><thead><tr><th>Version</th><th>Sent¹</th><th>Interview</th><th>Offer</th></tr></thead><tbody>{resumes.map(r=>{
        const tracked=jobs.filter(j=>j.history.some(e=>e.resumeId===r.id && e.stage!=="Saved")); return <tr key={r.id}><td>{r.title}</td><td>{tracked.length}</td><td>{tracked.filter(j=>j.history.some(e=>e.resumeId===r.id && e.stage==="Interview")).length}</td><td>{tracked.filter(j=>j.history.some(e=>e.resumeId===r.id && e.stage==="Offer")).length}</td></tr>;
      })}</tbody></table>:<p>Save a resume version to start comparing outcomes.</p>}<small>¹ Includes all entries you moved beyond Saved.</small></section>
      <section className="work-card"><h2>Application autofill</h2><p>Download and extract the extension. In Chrome, open Extensions, enable Developer mode, and choose Load unpacked. Open an employer form and select Fill this page to enter your contact details, employment profile and saved answers.</p><a href="/applypilot-form-filler.zip" download>Download Chrome extension</a></section>
      <JobFeed signedIn resume={resumes[0]?.body}/>
    </div><div><section className="work-card" id="tracker"><h2>Application tracker</h2>{jobs.filter(j=>j.followUp).sort((a,b)=>a.followUp!.localeCompare(b.followUp!)).map(j=><p key={j.id}>Follow up {j.followUp} ? <a href={"/workspace/application/"+j.id}>{j.company}</a></p>)}
      <details open={!jobs.length}><summary>Add a posting</summary><TaskForm action={saveJob} submit="Save posting">
        <label>Job title<input name="title" required maxLength={160}/></label><label>Employer<input name="company" required maxLength={160}/></label>
        <label>Posting URL<input name="url" type="url" required placeholder="https://" maxLength={2048}/></label>
        <label>Job description<textarea name="description" rows={4} maxLength={30000}/></label></TaskForm></details>
      {jobs.map(j=><article key={j.id} className="entry"><h3>{j.title}</h3><p>{j.company} · <a href={j.url} rel="noreferrer" target="_blank">Open employer application ↗</a></p>
        <p><a href={"/workspace/application/"+j.id}>Open application workspace</a></p><p><a href={"/workspace/tools?job="+j.id}>Review posting and practice interview</a></p>
        <TaskForm action={updateJob} submit="Update application"><input type="hidden" name="id" value={j.id}/>
        <label>Stage<select name="status" defaultValue={j.status}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
        <label>Resume used<select name="resumeId" defaultValue={j.resumeId ?? ""}><option value="">Choose a version</option>{resumes.map(r=><option value={r.id} key={r.id}>{r.title}</option>)}</select></label>
        </TaskForm></article>)}</section></div></div></main>;
}
