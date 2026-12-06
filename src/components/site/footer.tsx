"use client";

import { ArrowRight, Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Logo } from "./logo";
import { MonoLabel, Reveal } from "./section-heading";

const COLS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "#how" },
      { label: "Features", href: "#features" },
      { label: "Application autofill", href: "#top" },
      { label: "Resume tailoring", href: "#tailor" },
      { label: "ATS checker", href: "#ats" },
      { label: "Apply in 3 minutes", href: "#apply" },
    ],
  },
  {
    title: "Extra tools",
    links: [
      { label: "Ghost Job Detector", href: "#ghost" },
      { label: "Salary Radar", href: "#salary" },
      { label: "A/B Resume Lab", href: "#ablab" },
      { label: "Daily Streaks", href: "#streaks" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "FAQ", href: "#faq" },
      { label: "Careers", href: "#apply" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Terms of service", href: "/terms" },
    ],
  },
];

export function Footer() {
  const { toast } = useToast();
  return (
    <footer className="mt-auto">
      {/* final CTA */}
      <section className="relative overflow-hidden bg-panel py-20 text-panel-foreground lg:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 lg:block"
        >
          <Chrome className="h-full w-full text-white/[0.04]" strokeWidth={1} />
        </div>
        <Reveal className="relative mx-auto max-w-[720px] px-4 sm:px-6">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-panel-muted">
            Ready when you are
          </p>
          <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
            For once,{" "}
            <span className="serif-accent text-white">
              let the applications chase you.
            </span>
          </h2>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-panel-muted">
            Pip is ready when you are — reading jobs, tailoring resumes,
            filling forms and watching for ghosts while you get on with your
            life.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              className="h-11 gap-2 rounded-lg bg-teal px-5 text-[15px] font-medium text-white hover:bg-teal-strong"
              asChild
            >
              <a
                href="/applypilot-form-filler.zip"
                download
                onClick={() =>
                  toast({
                    title: "Extension downloaded",
                    description:
                      "Extract applypilot-form-filler.zip, open chrome://extensions with Developer mode on, and choose Load unpacked.",
                  })
                }
              >
                <Chrome className="size-4.5" />
                Add to Chrome — free
              </a>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11 gap-2 rounded-lg border-white/20 bg-transparent px-5 text-[15px] font-medium text-panel-foreground hover:bg-white/10 hover:text-white"
              asChild
            >
              <a href="#extras">
                Try the extra tools
                <ArrowRight className="size-4" />
              </a>
            </Button>
          </div>
          <p className="mt-5 font-mono text-[11px] text-panel-muted">
            Free, no card needed · Your resumes stay yours · Delete anytime
          </p>
        </Reveal>
      </section>

      {/* footer */}
      <div className="border-t border-border bg-white">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Job search tools — built, tuned and
              supported by the people who use them every day.
            </p>
            <p className="mt-4 text-sm font-medium text-foreground">
              hello@applypilot.app
            </p>
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">
              Every enquiry gets a reply via support within 12 hours.
            </p>
          </div>
          {COLS.map((c) => (
            <div key={c.title}>
              <MonoLabel className="uppercase tracking-[0.14em]">
                {c.title}
              </MonoLabel>
              <ul className="mt-4 space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-teal"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border">
          <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
            <span>© 2026 ApplyPilot Labs. All rights reserved.</span>
            <span className="font-mono text-[11px]">
              Your private workspace for tailored resumes and tracked applications.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
