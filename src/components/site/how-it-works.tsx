"use client";

import { Eyebrow, Reveal } from "./section-heading";

const STEPS = [
  {
    step: "01",
    title: "Bring the resume you already have",
    body: "Import a PDF, Word (.docx), or TXT resume—or edit text inside your original Word file while keeping its tables, margins, and styles intact.",
  },
  {
    step: "02",
    title: "Compare against any saved posting",
    body: "Save a posting in your workspace or capture it from your browser tab. See matched keywords, missing passages, and verified achievements side by side.",
  },
  {
    step: "03",
    title: "Fill the page. You hit Submit.",
    body: "Use the Chrome extension to fill your contact details, custom answers, and saved resume on the current application step—always stopping for your final review.",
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
            the part that gets you hired. Give it to ApplyPilot; keep the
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
