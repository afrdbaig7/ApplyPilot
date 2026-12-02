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
    q: "What exactly is ApplyPilot?",
    a: "An AI job-application copilot. It reads any job posting, ranks it against your resume, tailors your resume to that job in your own design, and fills the whole application for you on any job site — leaving it ready to send. On top of that sit five tools no other copilot has: a ghost-job detector, an interview copilot, a salary radar, an A/B resume lab and daily streaks. It is free to get started, no card needed.",
  },
  {
    q: "Can it really fill applications on any job site?",
    a: "Yes — including sites it has never seen. The copilot reads each form’s layout itself: company careers pages running Workday, Greenhouse, Lever, Ashby, Keka and Zoho Recruit, LinkedIn Easy Apply, Naukri, Internshala, Indeed and plain careers pages. It presses Next, adds your experience and education, answers the company’s custom questions from what it has learned about you, and attaches the right resume. About 4 seconds a form.",
  },
  {
    q: "Will it invent experience I don’t have?",
    a: "Never. ApplyPilot works from what you have actually done and never invents an employer, a role, a date or a credential. Tailoring rewords your real bullets in the job’s keywords and shows every change on its own line, so you keep what you like and dismiss what you don’t. Gaps are shown honestly, not papered over.",
  },
  {
    q: "Does tailoring keep my resume design?",
    a: "Completely. Upload your own Word or Google Doc and it stays exactly as you designed it — photo, fonts, colours, two columns, tables and layout. Only the words change, per job. Working from a PDF? We set it in a clean, ATS-friendly template instead.",
  },
  {
    q: "Is my resume ATS-friendly after ApplyPilot touches it?",
    a: "Yes, and measurably so. The scorer reads your resume the way an applicant tracking system does — structure, real headings, parseable contact details, lines that don’t merge fields — and every fix is one click. Tailoring then works each job’s own keywords into your resume wherever you genuinely have the experience, so it speaks the language the ATS and the recruiter are searching for.",
  },
  {
    q: "What are the five tools nobody else has?",
    a: "Ghost Job Detector scores any posting for the red flags of a fake or dead job before you spend an evening on it. Interview Copilot turns the job description into the questions you’ll actually be asked, with answer tips and 90-second mock rounds. Salary Radar shows the real pay band for your role, city and experience and writes your negotiation script. A/B Resume Lab ships two resume variants and lets recruiter behaviour pick the winner. Daily Streaks keeps the loop alive with XP, levels and a flame you’ll protect.",
  },
  {
    q: "Is my data private and secure?",
    a: "Sign in with Google or email. Your data is encrypted in transit and at rest, and we never let AI providers train on your resumes. Delete any resume and everything derived from it goes with it — immediately. The demos on this page run entirely in your browser; nothing you type here leaves your device.",
  },
  {
    q: "Is it really free? What’s the catch?",
    a: "No catch. Your ATS score, resume editor, builder, job matches and a weekly run of tailors and auto-fills are free for as long as you use them. When you want unlimited tailoring, unlimited applying and the five extra tools, there is one simple Pro plan — ₹499 a month — and a lifetime option if you’d rather never think about it again.",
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
