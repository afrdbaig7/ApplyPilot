"use client";

import * as React from "react";
import { scoreResumeReadiness } from "@/lib/ats-score";
import { importResume } from "@/lib/resume-import";
import { ScoreRing } from "./score-ring";

function applyBulletFix(text: string, lineIndex: number, fixedLine: string) {
  return text
    .split("\n")
    .map((line, idx) => (idx === lineIndex ? `- ${fixedLine}` : line))
    .join("\n");
}

export function AtsChecker({
  initialText,
  initialJd = "",
  showSignupCta = false,
}: {
  initialText?: string;
  initialJd?: string;
  showSignupCta?: boolean;
}) {
  const [text, setText] = React.useState(initialText ?? "");
  const [targetJd, setTargetJd] = React.useState(initialJd);
  const [name, setName] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const sequence = React.useRef(0);
  const report = React.useMemo(
    () => (text.trim() ? scoreResumeReadiness(text, targetJd) : null),
    [text, targetJd]
  );

  async function upload(file: File) {
    const request = ++sequence.current;
    setText("");
    setName("");
    setMessage("");
    setLoading(true);
    try {
      const parsed = await importResume(file);
      if (request !== sequence.current) return;
      setName(file.name);
      setText(parsed);
    } catch (error) {
      if (request === sequence.current) {
        setMessage(error instanceof Error ? error.message : "Unable to read this resume.");
      }
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }

  return (
    <section id="ats" className="scroll-mt-24 py-16">
      <div className="mx-auto max-w-4xl px-5">
        <h2 className="text-4xl font-semibold tracking-tight">ATS parseability &amp; readiness check</h2>
        <p className="my-4 text-muted-foreground">
          Upload a resume to check selectable text, contact details, standard section headings, date formats, and
          bullet clarity—free, with no account required.
        </p>
        <div className="work-card">
          <label>
            Upload resume for ATS check
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(file);
              }}
            />
          </label>
          <small>PDF with selectable text, Word (.docx), or TXT. Maximum 5 MB.</small>
          <label>
            Target job description (optional)
            <textarea
              rows={3}
              maxLength={20000}
              value={targetJd}
              onChange={(e) => setTargetJd(e.target.value)}
              placeholder="Paste a posting to check matched vs. missing keywords…"
            />
          </label>
          {initialText && !name && <p>Showing readiness check for your saved resume text.</p>}
          {loading && <p role="status">Reading your resume…</p>}
          {message && <p role="alert">{message}</p>}
        </div>

        {(name || initialText) && text && (
          <div className="work-card">
            <h3>{name || "Saved resume text"}</h3>
            <label>
              Extracted resume text
              <textarea maxLength={50000} rows={6} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
          </div>
        )}

        {report && (
          <div className="work-card" aria-label="ATS results">
            <h3>Resume writing score</h3>
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "center" }}>
              <div>
                <ScoreRing value={report.readinessScore} size={110} label={`Ready ${report.grade}`} />
                <p style={{ marginTop: 6, fontSize: "0.9em" }}>
                  <strong>Readiness:</strong> {report.readinessScore}/100 (structure &amp; clarity)
                </p>
              </div>
              {report.matchScore !== null && report.requirementCoverage && (
                <div>
                  <ScoreRing value={report.matchScore} size={110} label="Match" />
                  <p style={{ marginTop: 6, fontSize: "0.9em" }}>
                    <strong>Job match:</strong> {report.matchScore}/100 ({report.requirementCoverage.coveredCount}{" "}
                    covered, {report.requirementCoverage.partlyCoveredCount} partly,{" "}
                    {report.requirementCoverage.missingCount} missing)
                  </p>
                </div>
              )}
            </div>
            <p aria-live="polite">
              {report.score}/100 across 5 transparent checks (extractable text, contact info, section headings, dates,
              and bullet phrasing).
            </p>
            {report.checks.map((check) => (
              <article key={check.id} className="entry">
                <p>
                  <strong>{check.label}</strong> · {check.points}/{check.maxPoints} pts
                </p>
                <p>{check.detail}</p>
                {check.lineIndex !== undefined && check.fixedLine && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setText(applyBulletFix(text, check.lineIndex!, check.fixedLine!))}
                  >
                    {check.fixLabel}
                  </button>
                )}
              </article>
            ))}
            {targetJd.trim() && (
              <div className="entry">
                <p>
                  <strong>Matched keywords:</strong> {report.matchedKeywords.join(", ") || "None"}
                </p>
                <p>
                  <strong>Missing keywords:</strong> {report.missingKeywords.join(", ") || "None"}
                </p>
              </div>
            )}
            {showSignupCta && (
              <div className="entry">
                <p>
                  <strong>Ready to save versions and track applications?</strong>
                </p>
                <a className="btn inline-block" href="/signup?next=workspace">
                  Create free account
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
