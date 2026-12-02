"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Banknote,
  Check,
  Copy,
  MapPin,
  Radar,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Eyebrow, MonoLabel, Reveal } from "./section-heading";

/* -------------------------------------------------------------- data   */

const ROLES = [
  { name: "Backend Engineer", p25: 14, p50: 22, p75: 30, p90: 42 },
  { name: "Data Analyst", p25: 8, p50: 12, p75: 17, p90: 24 },
  { name: "Product Manager", p25: 16, p50: 24, p75: 33, p90: 45 },
  { name: "Operations Manager", p25: 9, p50: 14, p75: 20, p90: 28 },
  { name: "Marketing Lead", p25: 10, p50: 15, p75: 21, p90: 29 },
] as { name: string; p25: number; p50: number; p75: number; p90: number }[];

const CITIES = [
  { name: "Bengaluru", mult: 1.1 },
  { name: "Mumbai", mult: 1.08 },
  { name: "Gurugram", mult: 1.05 },
  { name: "Hyderabad", mult: 1.02 },
  { name: "Pune", mult: 1.0 },
  { name: "Remote (India)", mult: 0.92 },
];

function expMult(years: number) {
  if (years < 3) return 0.65;
  if (years < 7) return 1;
  if (years < 11) return 1.35;
  return 1.65;
}

/* ---------------------------------------------------------------- view  */

export function SalaryRadar() {
  const { toast } = useToast();
  const [roleName, setRoleName] = React.useState("Operations Manager");
  const [cityName, setCityName] = React.useState("Gurugram");
  const [years, setYears] = React.useState(6);
  const [ask, setAsk] = React.useState<number | null>(null);
  const [script, setScript] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const role = ROLES.find((r) => r.name === roleName)!;
  const city = CITIES.find((c) => c.name === cityName)!;
  const m = city.mult * expMult(years);

  const band = {
    p25: Math.round(role.p25 * m),
    p50: Math.round(role.p50 * m),
    p75: Math.round(role.p75 * m),
    p90: Math.round(role.p90 * m),
  };

  const lo = Math.round(band.p50 * 0.85);
  const hi = Math.round(band.p90 * 1.1);
  const askVal = ask ?? band.p75;
  const clampedAsk = Math.min(hi, Math.max(lo, askVal));

  const barMin = band.p25 * 0.9;
  const barMax = band.p90 * 1.08;
  const pos = (v: number) =>
    Math.min(100, Math.max(0, ((v - barMin) / (barMax - barMin)) * 100));

  const recommended = band.p75;
  const scriptText = `Hi [Hiring manager name] — thank you again for the update. Based on my ${years} ${
    years === 1 ? "year" : "years"
  } in ${role.name.toLowerCase()} roles and the market band for this position in ${cityName} (₹${band.p25}–${band.p75} LPA), I was targeting ₹${clampedAsk} LPA base. If that is stretchy this quarter, I am open to a joining bonus, or an early compensation review at six months. Either way — I am excited to get started and prove the number right.`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(scriptText);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = scriptText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    toast({
      title: "Negotiation script copied",
      description:
        "Paste it into your email or chat. Edit the bracketed name first.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const resetAsk = (r: string, c: string, y: number) => {
    const nr = ROLES.find((x) => x.name === r)!;
    const nc = CITIES.find((x) => x.name === c)!;
    const nm = nc.mult * expMult(y);
    const nb = {
      p50: Math.round(nr.p50 * nm),
      p90: Math.round(nr.p90 * nm),
    };
    setAsk(Math.round(nb.p50 * 1.2));
    return nb;
  };

  return (
    <section
      id="salary"
      className="scroll-mt-24 border-y border-border bg-muted/50 py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>Tool 3 · Salary Radar</Eyebrow>
            <h2 className="mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-foreground sm:text-4xl">
              Recruiters have a band.{" "}
              <span className="serif-accent">You should too.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
              The single biggest raise of your career happens in one sentence
              at the offer call. Radar shows the pay band for your role, city
              and experience — then writes the sentence for you.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <Radar className="mt-0.5 size-4 shrink-0 text-teal" />
                Bands shown as 25th → 90th percentile, adjusted for metro and
                years.
              </li>
              <li className="flex gap-2.5">
                <Banknote className="mt-0.5 size-4 shrink-0 text-teal" />
                The script asks near the top of the band — and pre-answers the
                “that’s stretchy” reply with a fallback that keeps the offer
                warm.
              </li>
              <li className="flex gap-2.5">
                <SlidersHorizontal className="mt-0.5 size-4 shrink-0 text-teal" />
                Drag the “your ask” slider to see how far past median you can
                push before it reads unrealistic.
              </li>
            </ul>
            <p className="mt-4 font-mono text-[11px] italic text-muted-foreground/80">
              Illustrative 2026 bands for India, mid-level base pay. Your real
              band is synced to live market data in the app.
            </p>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="rounded-lg border border-border bg-white p-5 shadow-[0_4px_24px_rgba(14,21,23,0.06)] sm:p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <MonoLabel>Role</MonoLabel>
                  <Select
                    value={roleName}
                    onValueChange={(v) => {
                      setRoleName(v);
                      resetAsk(v, cityName, years);
                    }}
                  >
                    <SelectTrigger className="mt-1.5 rounded-lg border-border bg-white focus:ring-teal/35">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r.name} value={r.name}>
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <MonoLabel>City</MonoLabel>
                  <Select
                    value={cityName}
                    onValueChange={(v) => {
                      setCityName(v);
                      resetAsk(roleName, v, years);
                    }}
                  >
                    <SelectTrigger className="mt-1.5 rounded-lg border-border bg-white focus:ring-teal/35">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CITIES.map((c) => (
                        <SelectItem key={c.name} value={c.name}>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="size-3.5" />
                            {c.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <MonoLabel>Experience</MonoLabel>
                  <span className="font-mono text-xs text-foreground">
                    {years} {years === 1 ? "year" : "years"}
                  </span>
                </div>
                <Slider
                  value={[years]}
                  min={0}
                  max={14}
                  step={1}
                  onValueChange={(v) => {
                    setYears(v[0]);
                    setAsk(null);
                  }}
                  className="mt-2"
                  aria-label="Years of experience"
                />
              </div>

              {/* band bar */}
              <div className="mt-5 rounded-lg border border-border bg-muted/50 p-4">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>
                    {roleName} · {cityName}
                  </span>
                  <span className="text-muted-foreground">
                    {lo}–{hi} LPA possible range
                  </span>
                </div>
                <div className="relative mt-4 h-3 rounded-full bg-accent">
                  {/* median marker */}
                  <div
                    className="absolute -top-1 h-5 w-0.5 bg-foreground/50"
                    style={{ left: `${pos(band.p50)}%` }}
                  >
                    <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground/70 px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
                      median {band.p50}
                    </span>
                  </div>
                  {/* ask marker */}
                  <motion.div
                    className="absolute -top-1.5 h-6 w-1.5 rounded-full bg-amber-500 shadow-md"
                    animate={{ left: `${pos(clampedAsk)}%` }}
                    transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  >
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-amber-500 px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
                      your ask {clampedAsk}
                    </span>
                  </motion.div>
                </div>
                <div className="mt-9 flex justify-between font-mono text-[10px] text-muted-foreground">
                  <span>p25 · {band.p25}</span>
                  <span>p75 · {band.p75}</span>
                  <span>p90 · {band.p90}</span>
                </div>
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <MonoLabel>Your ask</MonoLabel>
                    <span className="font-mono text-xs text-foreground">
                      {clampedAsk} LPA
                    </span>
                  </div>
                  <Slider
                    value={[clampedAsk]}
                    min={lo}
                    max={hi}
                    step={1}
                    onValueChange={(v) => setAsk(v[0])}
                    className="mt-2"
                    aria-label="Your ask in LPA"
                  />
                </div>
              </div>

              {/* script */}
              {script === null ? (
                <Button
                  onClick={() => setScript(scriptText)}
                  className="mt-4 w-full gap-2 rounded-lg bg-ink text-white hover:bg-ink/85"
                >
                  <Banknote className="size-4" />
                  Write my negotiation script
                </Button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 rounded-lg border border-border bg-muted/50 p-4"
                >
                  <p className="text-[11px] leading-relaxed text-foreground/85">
                    {scriptText}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-mono text-[10px] text-muted-foreground">
                      Aim:{" "}
                      {clampedAsk >= recommended ? "top of band" : "near median"}{" "}
                      · safe floor {band.p50} LPA
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1.5 rounded-md border-border px-3 text-[11px] font-medium shadow-none hover:bg-accent hover:text-accent-foreground"
                      onClick={copy}
                    >
                      {copied ? (
                        <>
                          <Check className="size-3 text-teal" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
