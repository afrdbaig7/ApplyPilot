"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Eyebrow, Reveal } from "./section-heading";

const FAQS = [
  {
    q: "How do I get started?",
    a: "Run the free ATS readiness check right on this page without an account, or sign up to save structured resume versions and track applications in your workspace.",
  },
  {
    q: "How does resume editing and export work?",
    a: "Import a selectable-text PDF, Word (.docx), or TXT resume into Resume studio, organize sections in structured outline or plain text, and export clean Classic or Modern PDF and Word files named after you and the role.",
  },
  {
    q: "What does the Chrome extension do?",
    a: "It connects to your ApplyPilot account (via browser session or an API token) to fill empty contact fields, ATS presets, custom answers, and your saved resume on the current page—stopping for your review before you submit.",
  },
  {
    q: "Can I export or delete my data?",
    a: "Yes. You can rename or delete individual resumes and applications, download a complete JSON export of your account, or permanently delete your account anytime from Account settings.",
  },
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
