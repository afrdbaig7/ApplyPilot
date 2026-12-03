"use client";
import {useState} from "react";
import {detectedSkills} from "@/lib/skill-fit";
export function NotesBuilder({apply}:{apply:(body:string)=>void}){
 const [notes,set]=useState("");const [preview,show]=useState("");
 function organize(){
   const sections=new Map<string,string[]>();let heading="";
   for(const raw of notes.split(/\r?\n/)){
     const line=raw.trim();if(!line)continue;
     const marker=/^(summary|profile|experience|education|projects|skills|certifications)\s*:\s*(.*)$/i.exec(line);
     if(marker){heading=marker[1][0].toUpperCase()+marker[1].slice(1).toLowerCase();if(!marker[2])continue;}
     const value=marker?marker[2]:line;
     const section=heading || (/\b(degree|bachelor|university|college|diploma|bsc|master of)\b/i.test(value)?"Education":/\b(project|capstone)\b/i.test(value)?"Projects":value.split(",").length>1 && detectedSkills(value).length>=2?"Skills":sections.size?"Experience":"Profile");
     const group=sections.get(section)??[];group.push(value);sections.set(section,group);
   }
   show([...sections].map(([name,rows])=>name+"\n"+rows.join("\n")).join("\n\n"));
 }
 return <details><summary>Build from notes or pasted LinkedIn profile</summary><label>Career notes<textarea value={notes} maxLength={45000} onChange={e=>{set(e.target.value);show("");}}/></label><button className="secondary" disabled={!notes.trim()} onClick={organize}>Organize notes</button>{preview&&<><label>Review sections<textarea value={preview} rows={8} onChange={e=>show(e.target.value)}/></label><button onClick={()=>apply(preview)}>Use this draft in editor</button></>}</details>;
}
