"use client";

import { Check } from "lucide-react";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

const STEPS = [
  {
    step: "01",
    title: "Check ATS readiness for free",
    body: "Upload a selectable-text PDF, Word (.docx), or TXT resume right on the homepage to verify headings, contact details, dates, and bullet clarity.",
  },
  {
    step: "02",
    title: "Organize every resume version",
    body: "Save structured resume versions in Classic or Modern templates, import notes, compare requirements against saved postings, and export PDF or Word files.",
  },
  {
    step: "03",
    title: "Track stages and fill with one click",
    body: "Follow every application across List and Kanban views, save evidence-based cover letters, and use the Chrome extension to fill empty fields on the active step.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Three steps.{" "}
            <span className="serif-accent">Clean, verifiable workflow.</span>
          </h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted-foreground">
            Keep every resume version, application stage, and cover letter together in one private workspace—always
            under your control.
          </p>
        </Reveal>

        <div className="flex flex-col">
          {STEPS.map((s, i) => (
            <Reveal key={s.step} delay={i * 0.08}>
              <div className="grid gap-3 border-t border-border py-7 sm:grid-cols-[56px_1fr] sm:gap-6">
                <span className="font-mono text-xs text-muted-foreground/70">{s.step}</span>
                <div>
                  <h3 className="flex items-center gap-2 text-lg font-semibold leading-snug text-foreground">
                    <Check className="size-4 text-teal" />
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
          <div className="border-t border-border" />
        </div>
      </div>
    </section>
  );
}
