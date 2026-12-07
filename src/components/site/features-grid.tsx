"use client";

import { Check } from "lucide-react";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

const FEATURES = [
  {
    title: "Structured resume studio",
    body: "Import PDF, Word (.docx), or TXT resumes, edit in structured outline or plain text, autosave drafts, and export clean Classic or Modern PDF and Word files.",
    tag: "PDF & DOCX export",
  },
  {
    title: "ATS readiness checker",
    body: "Checks extractable text, contact info, standard section headings, date formats, and bullet phrasing—plus optional keyword coverage against a posting.",
    tag: "Free, no sign-up",
  },
  {
    title: "Application tracker (List & Kanban)",
    body: "Save postings, drag cards across Saved, Applied, Interview, Offer, Rejected, and Closed stages, import CSV rows, and store recruiter contacts and follow-up dates.",
    tag: "List & Kanban views",
  },
  {
    title: "Evidence-based cover letters",
    body: "Compare a posting against your resume and verified achievement library to draft grounded letters with optional consent-gated model assistance.",
    tag: "No fabricated claims",
  },
  {
    title: "Chrome form-filler extension",
    body: "Sync with your ApplyPilot account to fill empty contact fields, ATS presets, custom answers, and your saved resume on the current application step.",
    tag: "User-initiated fill",
  },
  {
    title: "Full data export & account controls",
    body: "Download a complete JSON copy of your profile, resumes, and application history anytime, manage API tokens, or delete your account permanently.",
    tag: "Your data, always",
  },
];

export function FeaturesGrid() {
  return (
    <section id="features" className="scroll-mt-24 border-y border-border bg-muted/50 py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>Core features</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Everything ApplyPilot{" "}
            <span className="serif-accent">actually runs.</span>
          </h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted-foreground">
            Built around structured resume versions, transparent ATS checks, stage tracking, and user-reviewed
            autofill.
          </p>
          <MonoLabel className="mt-6 uppercase tracking-[0.14em]">
            Free account covers all core workspace tools
          </MonoLabel>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 2) * 0.08}>
              <div className="flex h-full flex-col rounded-lg border border-border bg-white p-5 transition-all duration-300 hover:border-teal/45 hover:shadow-[0_4px_20px_rgba(14,21,23,0.06)]">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-accent">
                    <Check className="size-3.5 text-teal" />
                  </span>
                  <h3 className="text-[15px] font-semibold leading-snug text-foreground">{f.title}</h3>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                <span className="mt-4 inline-flex w-fit items-center rounded-md bg-muted px-2 py-1 font-mono text-[10.5px] font-medium text-muted-foreground">
                  {f.tag}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
