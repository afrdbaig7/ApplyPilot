"use client";

import * as React from "react";
import {importResume} from "@/lib/resume-import";
import { ScoreRing } from "./score-ring";

/* ------------------------------------------------------------ analyzer */

type Issue = {
  id: number;
  kind: "weak" | "verb" | "number" | "sections";
  line?: string;
  lineIndex?: number;
  message: string;
  fix?: string;
  fixedLine?: string;
};

const WEAK_STARTS: [RegExp, string][] = [
  [/^responsible for handling/i, "Resolved"],
  [/^responsible for/i, "Owned"],
  [/^worked on/i, "Built"],
  [/^helped (with|to)?/i, "Drove"],
  [/^assisted (with|in)?/i, "Ran"],
  [/^involved in/i, "Led"],
  [/^participated in/i, "Led"],
  [/^duties included/i, "Owned"],
  [/^tasked with/i, "Owned"],
  [/^made/i, "Built"],
  [/^did/i, "Delivered"],
];

const STRONG_VERB =
  /^(built|led|launched|resolved|drove|cut|grew|shipped|designed|automated|reduced|increased|negotiated|owned|ran|created|improved|delivered|founded|trained|analyzed|migrated|scaled|saved)/i;

function analyze(text: string): { score: number; issues: Issue[] } {
  const issues: Issue[] = [];
  let id = 0;
  const lines = text
    .split("\n")
    .map((l) => l.trim().replace(/^[-•*]\s*/, ""))
    .filter((l) => l.length > 0);

  const email=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  if(text.trim() && !email.test(text))issues.push({id:id++,kind:"sections",message:"No readable email address found. Add your contact email on a separate line."});
  lines.forEach((line, idx) => {
    if(email.test(line)||/^https?:/.test(line)||/^\+?[\d ()-]{8,}$/.test(line))return;
    // skip section headings like "Experience"
    if (/^(experience|education|skills|projects|certifications)$/i.test(line))
      return;
    const hasNumber = /\d/.test(line);
    const weakMatch = WEAK_STARTS.find(([re]) => re.test(line));

    if (weakMatch) {
      const verb = weakMatch[1];
      const rest = line.replace(weakMatch[0], "");
      issues.push({
        id: id++,
        kind: "weak",
        line,
        lineIndex: idx,
        message: `“${line.slice(0, 42)}${line.length > 42 ? "…" : ""}” opens with a passive phrase recruiters skim past.`,
        fix: "Lead with the result",
        fixedLine: `${verb}${rest}`,
      });
    } else if (!STRONG_VERB.test(line)) {
      issues.push({
        id: id++,
        kind: "verb",
        line,
        lineIndex: idx,
        message: `“${line.slice(0, 42)}${line.length > 42 ? "…" : ""}” starts with a weak verb.`,
        fix: "A stronger verb",

      });
    }

    if (!hasNumber) {
      issues.push({
        id: id++,
        kind: "number",
        line,
        lineIndex: idx,
        message: `“${line.slice(0, 40)}${line.length > 40 ? "…" : ""}” has no number in it. Add a measurable result if you have one.`,
        fix: "Insert example metric",

      });
    }
  });

  if (!/(experience|education|skills)/i.test(text)) {
    issues.push({
      id: id++,
      kind: "sections",
      message:
        "No standard headings (Experience, Education, Skills) found — ATS parsers need real section names.",
      fix: "Note to self",
    });
  }

  const score = !lines.length ? 0 : Math.max(21, Math.min(98, 100 - issues.length * 13));
  return { score, issues };
}

function previewFix(text:string,issue:Issue){
  let index=-1;
  return text.split("\n").map(line=>{
    if(line.trim())index++;
    return line.trim() && index===issue.lineIndex && issue.fixedLine ? "- "+issue.fixedLine : line;
  }).join("\n");
}

function gradeOf(score: number) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 65) return "C";
  if (score >= 50) return "D";
  return "F";
}

export function AtsChecker({ initialText }: { initialText?: string }) {
  const [text, setText] = React.useState("");
  const [name, setName] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const sequence = React.useRef(0);
  const report = React.useMemo(() => text.trim() ? analyze(text) : null, [text]);
  async function upload(file: File) {
    const request = ++sequence.current;
    setText(""); setName(""); setMessage(""); setLoading(true);
    try {
      const parsed = await importResume(file);
      if (request !== sequence.current) return;
      setName(file.name); setText(parsed);
    } catch (error) {
      if (request === sequence.current) setMessage(error instanceof Error ? error.message : "Unable to read this resume.");
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }
  return <section id="ats" className="scroll-mt-24 py-16">
    <div className="mx-auto max-w-4xl px-5"><h2 className="text-4xl font-semibold tracking-tight">Check your ATS score</h2>
      <p className="my-4 text-muted-foreground">Upload your resume to check its readable text, headings, contact information and bullet points.</p>
      <div className="work-card"><label>Upload resume for ATS check
        <input type="file" accept=".pdf,.docx,.txt" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void upload(file);}}/>
      </label><small>PDF with selectable text, Word (.docx), or TXT. Maximum 5 MB.</small>
      {initialText && !name && <p>To check a saved version, upload its exported Word or PDF file.</p>}
      {loading && <p role="status">Reading your resume?</p>}{message && <p role="alert">{message}</p>}</div>
      {name && <div className="work-card"><h3>{name}</h3><label>Extracted resume text<textarea maxLength={50000} rows={6} value={text} onChange={e=>setText(e.target.value)}/></label></div>}
      {report && <div className="work-card" aria-label="ATS results"><h3>Resume writing score</h3>
        <ScoreRing value={report.score} size={110} label={gradeOf(report.score)}/>
        <p aria-live="polite">{report.score}/100 based on ApplyPilot?s writing checks.</p>
        {!report.issues.length && <p>No issues found by these checks.</p>}
        {report.issues.map(issue=><article key={issue.id} className="entry"><p>{issue.message}</p>
          {issue.fixedLine && <button className="secondary" onClick={()=>setText(previewFix(text,issue))}>{issue.fix}</button>}</article>)}</div>}
    </div></section>;
}
