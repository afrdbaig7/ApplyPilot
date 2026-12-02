"use client";

import { Eyebrow, Reveal } from "./section-heading";

const STEPS = [
  {
    step: "01",
    title: "Bring the resume you already have",
    body: "Your Word or Google Doc, exactly as you designed it — photo, fonts, colours, two columns, tables and all. No resume yet? Build one free from your notes, LinkedIn or an old PDF.",
  },
  {
    step: "02",
    title: "Open any job, anywhere",
    body: "A posting on LinkedIn, Naukri, Internshala or a company careers page — even one ApplyPilot has never seen. It reads the role in seconds and ranks your fit honestly, gaps included.",
  },
  {
    step: "03",
    title: "Watch it fill. You hit Send.",
    body: "The copilot tailors your resume to that job, opens the application and fills it page after page — experience, uploads, custom questions. It stops at Send, so the final call stays yours.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-8">
        {/* left — sticky heading */}
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Three steps.{" "}
            <span className="serif-accent">Then your evenings back.</span>
          </h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted-foreground">
            The busywork of applying — reading, rewriting, retyping — is not
            the part that gets you hired. Give it to the copilot; keep the
            decisions.
          </p>
        </Reveal>

        {/* right — numbered rows */}
        <div className="flex flex-col">
          {STEPS.map((s, i) => (
            <Reveal key={s.step} delay={i * 0.08}>
              <div className="grid gap-3 border-t border-border py-7 sm:grid-cols-[56px_1fr] sm:gap-6">
                <span className="font-mono text-xs text-muted-foreground/70">
                  {s.step}
                </span>
                <div>
                  <h3 className="text-lg font-semibold leading-snug text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
                    {s.body}
                  </p>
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
