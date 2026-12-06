"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow, Reveal } from "./section-heading";

const PLANS = [
  {
    name: "Free",
    price: "₹0",
    cadence: "forever",
    tagline: "Everything you need to organize and track applications.",
    cta: "Start free",
    highlight: false,
    features: [
      "ATS parseability & readiness checks",
      "Resume studio & Word design editor",
      "3 tailored resume versions per week",
      "Application tracker & calendar reminders",
      "Chrome autofill extension",
    ],
  },
  {
    name: "Pro",
    price: "₹499",
    cadence: "per month (incl. 18% GST)",
    tagline: "Unlimited tailored versions and higher daily drafting quotas.",
    cta: "Go Pro",
    highlight: true,
    features: [
      "Unlimited tailored resume versions",
      "Higher daily model-assisted draft quota",
      "Resume version stage comparison",
      "Priority email support within 12 hours",
    ],
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-24 py-20 lg:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <Eyebrow>Pricing</Eyebrow>
          <h2 className="text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.8rem]">
            Free to start. One plan when{" "}
            <span className="serif-accent">you’re hunting seriously.</span>
          </h2>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            No card for the free tier, ever. The ATS checker stays free no
            matter what — we’d rather you get hired than upsold.
          </p>
        </Reveal>

        <div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-2">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <div
                className={
                  "relative flex h-full flex-col rounded-lg border p-6 transition-all duration-300 " +
                  (p.highlight
                    ? "border-ink bg-panel text-panel-foreground shadow-[0_10px_40px_rgba(18,28,30,0.35)]"
                    : "border-border bg-white hover:border-teal/40 hover:shadow-[0_4px_20px_rgba(14,21,23,0.06)]")
                }
              >
                {p.highlight ? (
                  <span className="absolute -top-2.5 left-6 rounded-full bg-teal px-3 py-1 text-[11px] font-semibold text-white">
                    Most popular
                  </span>
                ) : null}
                <p
                  className={
                    "font-mono text-xs uppercase tracking-[0.14em] " +
                    (p.highlight ? "text-panel-muted" : "text-muted-foreground")
                  }
                >
                  {p.name}
                </p>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-4xl font-semibold tracking-tight">
                    {p.price}
                  </span>
                  <span
                    className={
                      "text-xs font-medium " +
                      (p.highlight ? "text-panel-muted" : "text-muted-foreground")
                    }
                  >
                    {p.cadence}
                  </span>
                </div>
                <p
                  className={
                    "mt-2 text-sm leading-relaxed " +
                    (p.highlight ? "text-panel-muted" : "text-muted-foreground")
                  }
                >
                  {p.tagline}
                </p>
                <ul className="mt-5 flex-1 space-y-2.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <span
                        className={
                          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md " +
                          (p.highlight ? "bg-teal/25" : "bg-accent")
                        }
                      >
                        <Check
                          className={
                            "size-3 " +
                            (p.highlight ? "text-teal" : "text-teal")
                          }
                        />
                      </span>
                      <span
                        className={
                          p.highlight
                            ? "text-panel-foreground/90"
                            : "text-foreground/85"
                        }
                      >
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>
                <Button
                  className={
                    "mt-6 w-full rounded-lg " +
                    (p.highlight
                      ? "bg-teal text-white hover:bg-teal-strong"
                      : "bg-ink text-white hover:bg-ink/85")
                  }
                  variant={p.highlight ? "default" : "default"}
                  asChild
                >
                  <a href="#apply">{p.cta}</a>
                </Button>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.2}>
          <p className="mt-8 text-center font-mono text-xs leading-relaxed text-muted-foreground">
            Students and anyone between jobs: write to us from the app — Pro is
            free for a month, no questions. Prices in INR; GST as applicable.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
