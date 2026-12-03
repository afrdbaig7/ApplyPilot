"use client";
import {NotesBuilder} from "./notes-builder";
import { useState, useEffect, useRef } from "react";
import { saveResume } from "@/app/workspace/actions";
import { overlap, tailorResume } from "@/lib/job-tools";
import { TaskForm } from "./task-form";
import {importResume} from "@/lib/resume-import";
import {writeDraft} from "@/app/workspace/document-actions";
import type {ResumeDraft} from "@prisma/client";
export function ResumeEditor({ versions, postings, draft }: { draft: ResumeDraft|null; versions: {id:string;title:string;body:string}[]; postings:{id:string;title:string;description:string}[] }) {
  const [text,setText] = useState(draft?.body ?? versions[0]?.body ?? "");
  const [title,setTitle] = useState(draft?.title ?? "");
  const [template,setTemplate]=useState<"Classic"|"Modern">(draft?.template==="Modern"?"Modern":"Classic");
  const [saveState,setSaveState]=useState("");
  const revision=useRef(draft?.revision??0);
  const current=useRef({title,body:text,template});
  const saved=useRef(JSON.stringify(current.current));
  useEffect(()=>{current.current={title,body:text,template};},[title,text,template]);
  useEffect(()=>{
    let busy=false, stopped=false;
    const timer=setInterval(async()=>{
      const values=current.current;const snapshot=JSON.stringify(values);
      if(busy||stopped||snapshot===saved.current)return;
      busy=true; setSaveState("Saving draft?");
      try{const next=await writeDraft({...values,revision:revision.current});
        if(next===null){stopped=true;setSaveState("Another tab changed this draft. Save a named version to preserve your edits.");}
        else {revision.current=next;saved.current=snapshot;setSaveState("Draft saved");}
      }catch{setSaveState("Draft could not be saved. Retrying?");}finally{busy=false;}
    },800);
    return ()=>clearInterval(timer);
  },[]);
  const [description,setDescription] = useState("");
  const [feedback,setFeedback] = useState("");
  return <section className="work-card" id="resumes"><h2>Resume studio</h2><NotesBuilder apply={setText}/>
    <label>Start from a saved version<select defaultValue={versions[0]?.id ?? ""} onChange={e => setText(versions.find(v => v.id === e.target.value)?.body ?? "")}>
      <option value="">Blank resume</option>{versions.map(v => <option key={v.id} value={v.id}>{v.title}</option>)}</select></label>
    <label>Import resume (PDF, DOCX or TXT)<input type="file" accept=".pdf,.docx,.txt" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;try{setText(await importResume(file));setFeedback("Imported. Review the text below.");}catch(error){setFeedback(error instanceof Error?error.message:"Import failed.");}}}/></label>
    <label>Tailor to a saved posting<select defaultValue="" onChange={e => setDescription(postings.find(j => j.id===e.target.value)?.description ?? "")}>
      <option value="">Choose a posting or paste its description below</option>{postings.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}</select></label>
    <label>Job description<textarea value={description} maxLength={30000} onChange={e=>setDescription(e.target.value)} rows={3}/></label>
    <button className="secondary" disabled={!description.trim() || !text.trim()} onClick={()=>{
      const revised=tailorResume(text,description); setText(revised);
      const matched=overlap(text,description); setFeedback((revised===text ? "Bullet order unchanged." : "Reordered bullets within each section.") + (matched.length ? " Matching terms: "+matched.slice(0,12).join(", ")+".":" No shared terms found."));
    }}>Prioritize relevant bullets</button><p role="status">{feedback}</p>
    <TaskForm action={saveResume} submit="Save resume version"><label>Template<select name="template" value={template} onChange={e=>setTemplate(e.target.value as typeof template)}><option>Classic</option><option>Modern</option></select></label><small role="status">{saveState}</small><label>Version name<input name="title" required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Software engineer · December"/></label>
      <label>Resume text<textarea name="body" required maxLength={50000} rows={10} value={text} onChange={e=>setText(e.target.value)} /></label></TaskForm>
    {versions.map(v=><p key={v.id}><a href={"/workspace/resumes/"+v.id}>{v.title} · View and export</a> · <a href={"/workspace/tools?resume="+v.id+"#ats"}>Check writing</a></p>)}
  </section>;
}
