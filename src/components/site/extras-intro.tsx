"use client";

import {
  ArrowDown,
  FlaskConical,
  Flame,
  IndianRupee,
  ScanSearch,
  ShieldAlert,
} from "lucide-react";
import { Eyebrow, Reveal } from "./section-heading";

const TOOLS = [
  {
    href: "#ghost",
    icon: ShieldAlert,
    name: "Ghost Job Detector",
    line: "Scores any posting for the red flags of a fake or dead job — before you spend your evening on it.",
    tint: "bg-red-50 text-red-600",
  },
  {
    href: "#interview",
    icon: ScanSearch,
    name: "Interview Copilot",
    line: "Turns the job description into the questions you will actually be asked — with the answers hiring panels reward.",
    tint: "bg-[#efedff] text-[#4535c2]",
  },
  {
    href: "#salary",
    icon: IndianRupee,
    name: "Salary Radar",
    line: "Real pay bands for your role, city and experience — and the negotiation script that asks for the top of yours.",
    tint: "bg-accent text-teal",
  },
  {
    href: "#ablab",
    icon: FlaskConical,
    name: "A/B Resume Lab",
    line: "Ship two versions of your resume and let recruiter behaviour — not hunches — pick the winner.",
    tint: "bg-amber-100 text-amber-700",
  },
  {
    href: "#streaks",
    icon: Flame,
    name: "Daily Streaks",
    line: "A small daily loop — tailor one, send one, follow up once — that turns a terrifying hunt into a game you keep winning.",
    tint: "bg-orange-100 text-orange-600",
  },
];

export function ExtrasIntro() {
  return (
    <section id="extras" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <Eyebrow>Only on ApplyPilot</Eyebrow>
          <h2 className="text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Five tools no other copilot has.{" "}
            <span className="serif-accent">Try them right here.</span>
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Auto-apply is table stakes. What actually decides whether you get
            hired is picking the right jobs, reading the room, and knowing your
            worth. So we built tools for exactly that — and every one below is
            a live demo, not a screenshot.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TOOLS.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.07}>
              <a
                href={t.href}
                className="group flex h-full flex-col gap-3 rounded-lg border border-border bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-teal/45 hover:shadow-[0_4px_20px_rgba(14,21,23,0.06)]"
              >
                <span
                  className={
                    "grid size-10 place-items-center rounded-lg " + t.tint
                  }
                >
                  <t.icon className="size-5" />
                </span>
                <p className="text-[15px] font-semibold leading-snug">
                  {t.name}
                </p>
                <p className="flex-1 text-xs leading-relaxed text-muted-foreground">
                  {t.line}
                </p>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-teal transition-transform group-hover:translate-x-0.5">
                  Try the demo
                  <ArrowDown className="size-3" />
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
