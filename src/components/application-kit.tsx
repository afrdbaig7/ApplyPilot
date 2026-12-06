"use client";
import { useState } from "react";
import type { Application, Resume, StageEvent } from "@prisma/client";
import { detectedSkills } from "@/lib/skill-fit";
import { requirements, writingSuggestions } from "@/lib/application-kit";
import { checkPosting, addAchievement, modelDraft, saveKit } from "@/app/workspace/kit-actions";
import { editJobDetails, saveResume } from "@/app/workspace/actions";
import { TaskForm } from "./task-form";

type Props = {
  job: Application & { history: StageEvent[] };
  versions: Resume[];
  achievements: string[];
  model: boolean;
};

export function ApplicationKit({ job, versions, achievements, model }: Props) {
  const [id, select] = useState(job.resumeId ?? versions[0]?.id ?? "");
  const resume = versions.find((v) => v.id === id);
  const [body, edit] = useState(resume?.body ?? "");
  const [letter, setLetter] = useState(job.letter);
  const [facts, setFacts] = useState<string[]>([]);
  const [rewrite, setRewrite] = useState("");
  const [line, pickLine] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);

  const evidence = requirements(job.description, body);
  const suggestions = writingSuggestions(body);
  const lines = body.split("\n");

  async function generate(task: "letter" | "rewrite", material: string, set: (s: string) => void) {
    if (!consentGiven) {
      setNotice("Please check the consent box before sending your text to the external model provider.");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      set(await modelDraft(task, material.slice(0, 60000), consentGiven));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Generation unavailable. Retry or continue editing manually.");
    } finally {
      setBusy(false);
    }
  }

  function prioritizeSkills() {
    const needed = new Set(detectedSkills(job.description).map((s) => s.toLowerCase()));
    const updated = body.replace(/(^skills\s*:\s*|^skills[ \t]*\n)([^\n]+)/im, (_, heading, row) => {
      const parts = String(row)
        .split(/[,;|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      return (
        heading +
        parts.sort((a, b) => Number(needed.has(b.toLowerCase())) - Number(needed.has(a.toLowerCase()))).join(", ")
      );
    });
    edit(updated);
    setNotice(
      updated === body
        ? "Skills are already ordered, or no comma-separated Skills section was found."
        : "Review the reordered skills before saving."
    );
  }

  const hidden = <input type="hidden" name="id" value={job.id} />;

  return (
    <div className="work-grid">
      <div>
        <section className="work-card">
          <h2>Tailor a resume</h2>
          <label>
            Source version
            <select
              value={id}
              onChange={(e) => {
                select(e.target.value);
                edit(versions.find((v) => v.id === e.target.value)?.body ?? "");
                setRewrite("");
                pickLine(0);
              }}
            >
              <option value="">Choose resume</option>
              {versions.map((v) => (
                <option value={v.id} key={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
          </label>
          {evidence.map((r, i) => (
            <p key={i}>
              <strong>{r.term}</strong> · {r.priority}
              <br />
              {r.evidence || "No matching passage found"}
            </p>
          ))}
          {suggestions.map((s) => (
            <Suggestion
              key={id + s.index + s.before}
              before={s.before}
              after={s.after}
              accept={() => edit(lines.map((l, i) => (i === s.index ? s.after : l)).join("\n"))}
            />
          ))}
          {model && (
            <>
              <label className="inline-check">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                />
                I consent to sending the selected resume/job text to the configured model provider.
              </label>
              <label>
                Bullet or summary to rewrite
                <select
                  value={line}
                  onChange={(e) => {
                    pickLine(Number(e.target.value));
                    setRewrite("");
                  }}
                >
                  {lines.map((l, i) => (
                    <option key={i} value={i}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={busy || !body || !consentGiven}
                onClick={() =>
                  void generate("rewrite", JSON.stringify({ source: lines[line], posting: job.description }), setRewrite)
                }
              >
                Suggest wording
              </button>
              {rewrite && (
                <Suggestion
                  key={rewrite}
                  before={lines[line]}
                  after={rewrite}
                  accept={() => {
                    edit(lines.map((l, i) => (i === line ? rewrite : l)).join("\n"));
                    setRewrite("");
                  }}
                />
              )}
            </>
          )}
          <button type="button" className="secondary" disabled={!body} onClick={prioritizeSkills}>
            Prioritize existing skills for this job
          </button>
          <TaskForm action={saveResume} submit="Save tailored version">
            {hidden}
            <input name="sourceVersionId" type="hidden" value={id} />
            <input type="hidden" name="title" value={(job.title + " · tailored").slice(0, 160)} />
            <label>
              Reviewed resume
              <textarea
                name="body"
                rows={8}
                value={body}
                required
                maxLength={50000}
                onChange={(e) => edit(e.target.value)}
              />
            </label>
          </TaskForm>
        </section>

        <section className="work-card">
          <h2>Cover letter</h2>
          {achievements.map((s) => (
            <label className="inline-check" key={s}>
              <input
                type="checkbox"
                checked={facts.includes(s)}
                onChange={(e) => setFacts(e.target.checked ? [...facts, s] : facts.filter((x) => x !== s))}
              />
              {s}
            </label>
          ))}
          <button
            type="button"
            disabled={!body}
            onClick={() =>
              setLetter(
                [
                  "Dear " + job.company + " hiring team,",
                  "I am applying for the " + job.title + " role.",
                  ...new Set([...evidence.map((r) => r.evidence).filter(Boolean).slice(0, 2), ...facts]),
                  "I would welcome the opportunity to discuss how this experience fits your team.",
                  "Thank you for your consideration.",
                ].join("\n\n")
              )
            }
          >
            Draft from my evidence
          </button>
          {model && (
            <button
              type="button"
              disabled={busy || !consentGiven}
              onClick={() =>
                void generate(
                  "letter",
                  JSON.stringify({
                    company: job.company,
                    job: job.title,
                    description: job.description,
                    resume: body,
                    facts,
                  }),
                  setLetter
                )
              }
            >
              Generate with model
            </button>
          )}
          <TaskForm action={saveKit} submit="Save letter">
            {hidden}
            <label>
              Letter
              <textarea
                name="letter"
                rows={8}
                maxLength={16000}
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
              />
            </label>
          </TaskForm>
          {job.letter && (
            <p>
              <a href={job.id + "/export?format=pdf"}>Download letter PDF</a> ·{" "}
              <a href={job.id + "/export"}>Download Word</a>
            </p>
          )}
        </section>
      </div>

      <div>
        <section className="work-card">
          <h2>Application timeline</h2>
          {versions
            .filter((v) => v.tailoredForId === job.id)
            .map((v) => (
              <details key={v.id}>
                <summary>
                  {v.title} · {v.createdAt.toISOString().slice(0, 10)}
                </summary>
                <div className="version-pair">
                  <div>
                    <strong>Original</strong>
                    <pre>{versions.find((r) => r.id === v.sourceVersionId)?.body ?? "Started blank"}</pre>
                  </div>
                  <div>
                    <strong>Tailored</strong>
                    <pre>{v.body}</pre>
                  </div>
                </div>
                <a href={"/workspace/resumes/" + v.id}>View and export version</a>
              </details>
            ))}
          <p>
            {job.listingState}
            {job.checkedAt && " · " + job.checkedAt.toISOString().slice(0, 16) + " UTC"}
          </p>
          <TaskForm action={checkPosting} submit="Check posting availability">
            {hidden}
          </TaskForm>
          {job.history.map((e) => (
            <p key={e.id}>
              {e.at.toISOString().slice(0, 10)} · {e.stage}
            </p>
          ))}
          <TaskForm action={saveKit} submit="Save reminder">
            {hidden}
            <label>
              Follow-up date
              <input name="date" type="date" defaultValue={job.followUp ?? ""} />
            </label>
          </TaskForm>
          {job.followUp && <a href={job.id + "/export?format=ics"}>Add to calendar</a>}
        </section>

        <section className="work-card">
          <h2>Application details &amp; notes</h2>
          <TaskForm action={editJobDetails} submit="Update details">
            {hidden}
            <label>
              Job title
              <input name="title" required maxLength={160} defaultValue={job.title} />
            </label>
            <label>
              Employer
              <input name="company" required maxLength={160} defaultValue={job.company} />
            </label>
            <label>
              Recruiter / contact name
              <input name="contactName" maxLength={120} defaultValue={job.contactName ?? ""} />
            </label>
            <label>
              Contact email
              <input name="contactEmail" type="email" maxLength={254} defaultValue={job.contactEmail ?? ""} />
            </label>
            <label>
              Notes
              <textarea name="notes" rows={4} maxLength={5000} defaultValue={job.notes} />
            </label>
          </TaskForm>
        </section>

        <section className="work-card">
          <h2>Achievement library</h2>
          <TaskForm action={addAchievement} submit="Save achievement">
            <label>
              Verified achievement
              <textarea required name="statement" maxLength={800} />
            </label>
          </TaskForm>
        </section>
        <p role="status">{notice}</p>
      </div>
    </div>
  );
}

function Suggestion({ before, after, accept }: { before: string; after: string; accept: () => void }) {
  const [dismissed, set] = useState(false);
  if (dismissed) return null;
  return (
    <article className="entry">
      <p>Original · {before}</p>
      <p>Suggested · {after}</p>
      <button type="button" onClick={accept}>
        Accept edit
      </button>{" "}
      <button type="button" className="secondary" onClick={() => set(true)}>
        Reject edit
      </button>
    </article>
  );
}
