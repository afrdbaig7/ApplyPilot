"use client";
import { useEffect, useState } from "react";
import type { loadJobs } from "@/lib/jobs";
import {detectedSkills,fitFor} from "@/lib/skill-fit";
import { saveJob } from "@/app/workspace/actions";
import { SalaryNote } from "./salary-note";
import { TaskForm } from "./task-form";
type Feed = Awaited<ReturnType<typeof loadJobs>>;
export function JobFeed({ resume = "", signedIn = false }: { resume?: string; signedIn?: boolean }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [paid, setPaid] = useState(false);
  const [limit, setLimit] = useState(5);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/jobs", { signal: controller.signal }).then(async r => { if (!r.ok) throw Error(); setFeed(await r.json()); })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);
  const words = query.toLowerCase().trim().split(/\s+/);
  const owned=new Set(detectedSkills(resume));
  const jobs = (feed?.jobs ?? []).filter(j => words.every(w => [j.title,j.location,j.company].join(" ").toLowerCase().includes(w)) && (!paid || j.salary))
    .map(j => ({ ...j, fit:fitFor(detectedSkills(j.title+" "+j.description),owned) })).sort((a,b) => (b.fit.score??-1)-(a.fit.score??-1));
  return <section id="jobs" className="work-card"><h2>Live openings</h2><p>Employer postings via Lever. {resume && "Ranked by recognized skill coverage with your latest resume."}</p>
    <label>Search roles, places or companies<input value={query} onChange={e => {setQuery(e.target.value); setLimit(5);}} /></label>
    <label className="inline-check"><input type="checkbox" checked={paid} onChange={e => setPaid(e.target.checked)} /> Show published salary ranges</label>
    {feed && <small>Feed loaded {new Date(feed.checkedAt).toLocaleString()} ? Employer feeds refresh every 15 minutes.</small>}
    {error && <p role="alert">Could not load postings. Refresh to retry.</p>}
    {!error && !feed && <p role="status">Loading employer postings…</p>}
    {Boolean(feed?.unavailable.length) && <p role="status">Boards currently unavailable: {feed?.unavailable.join(", ")}.</p>}
    {feed && !jobs.length && <p>No matching openings from the available boards.</p>}
    {jobs.slice(0,limit).map(j => <article className="entry" key={j.url}><h3><a href={j.url} target="_blank" rel="noreferrer">{j.title} ↗</a></h3>
      <p>{j.company} · {j.location}</p>
      {j.salary && <p>{j.salary.currency} {j.salary.min.toLocaleString()}–{j.salary.max.toLocaleString()} / {j.salary.interval}</p>}
      {j.salary && <SalaryNote company={j.company} title={j.title} salary={j.salary}/>}
      {resume && j.fit.score!==null && <details><summary>Skill coverage {j.fit.score}% ({j.fit.matched.length}/{j.fit.matched.length+j.fit.missing.length})</summary><p>In your resume: {j.fit.matched.join(", ")||"None identified"}</p><p>Missing from your resume: {j.fit.missing.join(", ")||"None identified"}</p></details>}
      {signedIn && <TaskForm submit="Save posting" action={saveJob}>{["company","title","description","url"].map(k => <input key={k} type="hidden" name={k} value={j[k as "company"]} />)}</TaskForm>}
    </article>)}
    {jobs.length > limit && <button className="secondary" onClick={() => setLimit(limit + 10)}>Show more openings</button>}
  </section>;
}
