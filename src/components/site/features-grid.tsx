"use client";

import { Check } from "lucide-react";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

const FEATURES = [
  {
    title: "One-click form fill",
    body: "Fills empty contact fields, custom answers, and your saved resume on the current application step—always leaving final review and submission to you.",
    tag: "User-initiated fill",
  },
  {
    title: "Design-true Word editing",
    body: "Edit text inside your own Word (.docx) copy so tables, images, margins and styles stay untouched, or export structured Classic and Modern PDFs.",
    tag: "Your design kept",
  },
  {
    title: "ATS parseability check",
    body: "Checks selectable text, contact details, standard section headings, date formats, and bullet clarity—plus optional keyword coverage against a posting.",
    tag: "Free, no sign-up",
  },
  {
    title: "Requirement & evidence matching",
    body: "Compare a saved posting against your resume and verified achievements to see matched terms and missing passages before saving a tailored version.",
    tag: "No fabricated claims",
  },
  {
    title: "Structured resume builder",
    body: "Start from your career notes, an old PDF, or Word file and organize structured sections you can reorder, check, and export as PDF or Word.",
    tag: "PDF & DOCX export",
  },
  {
    title: "Application tracker",
    body: "Every resume version you send is linked to the application stage history, cover letter, notes, and follow-up reminders in your private workspace.",
    tag: "List & Kanban views",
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
            <span className="serif-accent">in one place.</span>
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
