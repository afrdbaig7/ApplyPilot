"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Eyebrow, Reveal } from "./section-heading";

const FAQS = [
  {q:"How do I get started?",a:"Create an account or log in, then import a PDF, Word or text resume into your workspace."},
  {q:"How does tailoring work?",a:"Save a job posting, compare its requirements with your experience and review edits before saving a new resume version."},
  {q:"Where are my applications saved?",a:"Your private workspace stores your applications, resume versions, cover letters and follow-up dates."},
  {q:"How do I apply to an opening?",a:"Open the employer link from your tracker and review the application before submitting it on the employer site."},
];

export function Faq() {
  return (
    <section
      id="faq"
      className="scroll-mt-24 border-t border-border bg-muted/50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Asked everywhere,{" "}
            <span className="serif-accent">answered once.</span>
          </h2>
        </Reveal>
        <Reveal className="mt-10">
          <div className="rounded-lg border border-border bg-white px-6">
            <Accordion type="single" collapsible className="w-full">
              {FAQS.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`item-${i}`}
                  className="border-border last:border-b-0"
                >
                  <AccordionTrigger className="py-5 text-left text-[15px] font-semibold hover:no-underline">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
