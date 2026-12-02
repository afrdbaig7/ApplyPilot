"use client";

import { Check } from "lucide-react";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

const FEATURES = [
  {
    title: "Auto-apply copilot",
    body: "Fills the whole application on any job site, page after page, in about 4 seconds a form — and answers the company's custom questions from what it has learned about you.",
    tag: "3.7 s average fill",
  },
  {
    title: "Design-true tailoring",
    body: "Rewrites your bullets, summary and skills for each job, loaded with the words recruiters and ATS filters search for. Your photo, fonts, colours and layout stay untouched.",
    tag: "Your design kept",
  },
  {
    title: "ATS score, raised in a click",
    body: "Scored the way recruiters and applicant tracking systems read: writing, structure, parseable contact details. Every fix listed, applied in one click, with the score you'll land at.",
    tag: "Free, no sign-up",
  },
  {
    title: "Best-fit job ranking",
    body: "200,000+ open jobs checked every day and ranked against your resume, showing the skills you already have and the few you're missing — so you apply where you stand out.",
    tag: "Ranked to your resume",
  },
  {
    title: "Free resume builder",
    body: "Start from your notes, your LinkedIn or an old PDF and get a clean, ATS-friendly resume you can edit, score and download as PDF or Word. No template lock-in.",
    tag: "No resume needed",
  },
  {
    title: "Application tracker",
    body: "Every resume you send is saved with the job it went to, so you always know which version a recruiter has — and which application is worth a follow-up.",
    tag: "One resume, many jobs",
  },
];

export function FeaturesGrid() {
  return (
    <section id="features" className="scroll-mt-24 border-y border-border bg-muted/50 py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
        {/* left — heading */}
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>Core features</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            The whole job hunt,{" "}
            <span className="serif-accent">in one copilot.</span>
          </h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted-foreground">
            Ranking, tailoring, scoring, filling, tracking — the five jobs of a
            job search, done by one tool that learns you as it goes.
          </p>
          <MonoLabel className="mt-6 uppercase tracking-[0.14em]">
            Free tier covers all of the below
          </MonoLabel>
        </Reveal>

        {/* right — benefit cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 2) * 0.08}>
              <div className="flex h-full flex-col rounded-lg border border-border bg-white p-5 transition-all duration-300 hover:border-teal/45 hover:shadow-[0_4px_20px_rgba(14,21,23,0.06)]">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-accent">
                    <Check className="size-3.5 text-teal" />
                  </span>
                  <h3 className="text-[15px] font-semibold leading-snug text-foreground">
                    {f.title}
                  </h3>
                </div>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {f.body}
                </p>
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
