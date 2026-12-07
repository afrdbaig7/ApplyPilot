import { createHmac } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { scoreResumeReadiness } from "@/lib/ats-score";
import { hashDescription, requirements, writingSuggestions } from "@/lib/application-kit";
import { formatDayInZone, keywords, overlap, streak, tailorResume } from "@/lib/job-tools";
import { calculateModelCostMicros } from "@/lib/usage";
import { verifyRazorpaySignature, verifyStripeSignature } from "@/lib/billing";
import { extractClientIp, verifyTurnstile } from "@/lib/accounts";
import { isEmailVerificationRequired } from "@/lib/auth";
import { formatStructuredResume, parseStructuredResume, safeExportFilename } from "@/lib/resume-model";
import { detectedSkills, fitFor } from "@/lib/skill-fit";

describe("ats-score", () => {
  it("scores parseable resumes cleanly without penalizing names or schools", () => {
    const resume = [
      "Asha Nair",
      "asha@example.com · https://linkedin.com/in/asha",
      "Experience",
      "Operations Lead · Marigold · 2022 - 2025",
      "- Cut delivery SLA misses by 30% across 14 warehouses",
      "- Managed vendor contracts and daily reporting",
      "Education",
      "B.Tech, 2020",
      "Skills",
      "SQL, Excel, Vendor Management, Operations, Python, TypeScript",
    ].join("\n");

    const report = scoreResumeReadiness(resume, "Looking for SQL and Python operations leader");
    expect(report.score).toBeGreaterThanOrEqual(85);
    expect(report.matchedKeywords).toContain("sql");
    expect(report.matchedKeywords).toContain("python");
  });

  it("flags weak bullet phrasing only on actual bullet lines", () => {
    const report = scoreResumeReadiness("Experience\n- Responsible for building SQL reports");
    const bulletsCheck = report.checks.find((c) => c.id === "bullets");
    expect(bulletsCheck?.passed).toBe(false);
    expect(bulletsCheck?.fixedLine).toContain("building SQL reports");
  });
});

describe("job-tools & skill-fit", () => {
  it("preserves role order and reorders only skills lists", () => {
    const resume = "Experience\n- Led team A\n- Built team B\nSkills: Excel, Python, SQL";
    const tailored = tailorResume(resume, "Need SQL and Python experience");
    expect(tailored.indexOf("Led team A")).toBeLessThan(tailored.indexOf("Built team B"));
    expect(tailored).toMatch(/Skills:\s*(Python, SQL|SQL, Python)/);
  });

  it("computes user streaks in local timezone", () => {
    const now = new Date("2026-12-06T20:00:00Z"); // 2026-12-07 01:30 IST
    const istDay = formatDayInZone(now, "Asia/Kolkata");
    expect(istDay).toBe("2026-12-07");
    expect(streak(["2026-12-06", "2026-12-07"], now, "Asia/Kolkata")).toBe(2);
    expect(streak(["2026-12-05", "2026-12-06"], now, "UTC")).toBe(2);
  });

  it("calculates keyword overlap and skill fit", () => {
    const owned = new Set(detectedSkills("Built TypeScript and PostgreSQL APIs"));
    const fit = fitFor(["TypeScript", "PostgreSQL", "Kubernetes"], owned);
    expect(fit.score).toBe(67);
    expect(fit.matched).toEqual(["TypeScript", "PostgreSQL"]);
    expect(fit.missing).toEqual(["Kubernetes"]);
    expect(keywords("SQL and Python").has("sql")).toBe(true);
    expect(overlap("Built SQL tools", "SQL required")).toContain("sql");
  });
});

describe("application-kit", () => {
  it("matches domain-agnostic requirements and writing suggestions", () => {
    const reqs = requirements("Required: Vendor Management and monthly budget forecasting.", "Led vendor management for 10 hubs.");
    expect(reqs.length).toBeGreaterThan(0);
    expect(reqs[0].priority).toBe("Required");
    expect(hashDescription("abc")).toHaveLength(64);
    const edits = writingSuggestions("Responsible for building the API in order to scale.");
    expect(edits[0].after).toContain("Built");
    expect(edits[0].after).toContain("to scale");
  });
});

describe("resume-model & phase0 foundations", () => {
  it("parses and reformats structured resume sections and export filenames", () => {
    const raw = "Asha Nair\nasha@example.com\n\nExperience\nAnalyst · Acme · 2023\n- Built SQL reports\n\nSkills\nSQL, Python";
    const parsed = parseStructuredResume(raw);
    expect(parsed.contact.name).toBe("Asha Nair");
    expect(parsed.contact.email).toBe("asha@example.com");
    expect(parsed.experience[0].bullets[0]).toBe("Built SQL reports");
    expect(formatStructuredResume(parsed)).toContain("Built SQL reports");
    expect(safeExportFilename("Asha Nair", "Senior Analyst")).toBe("asha-nair-senior-analyst");
  });

  it("calculates token-based model cost in micros", () => {
    expect(calculateModelCostMicros(0, 0)).toBe(0);
    expect(
      calculateModelCostMicros(1000, 500, { inputMicrosPer1k: 200, outputMicrosPer1k: 800 }),
    ).toBe(600);
    expect(calculateModelCostMicros(1, 0, { inputMicrosPer1k: 150, outputMicrosPer1k: 600 })).toBe(1);
  });

  it("verifies Razorpay and Stripe webhook signatures and rejects tampering or stale timestamps", () => {
    const body = '{"event":"subscription.charged"}';
    const rzpSecret = "rzp_secret_123";
    const rzpSig = createHmac("sha256", rzpSecret).update(body).digest("hex");
    expect(verifyRazorpaySignature(body, rzpSig, rzpSecret)).toBe(true);
    expect(verifyRazorpaySignature(body + " ", rzpSig, rzpSecret)).toBe(false);

    const stripeSecret = "whsec_test_123";
    const now = 1_750_000_000;
    const stripeSigHex = createHmac("sha256", stripeSecret).update(`${now}.${body}`).digest("hex");
    const stripeHeader = `t=${now},v1=${stripeSigHex}`;
    expect(verifyStripeSignature(body, stripeHeader, stripeSecret, 300, now + 60)).toBe(true);
    expect(verifyStripeSignature(body, stripeHeader, stripeSecret, 300, now + 600)).toBe(false);
    expect(verifyStripeSignature(body, `t=${now},v1=deadbeef`, stripeSecret, 300, now)).toBe(false);
  });

  it("extracts client IP from trusted proxy headers without trusting spoofed x-forwarded-for prefixes", () => {
    const mkLookup = (map: Record<string, string>) => (name: string) => map[name.toLowerCase()];
    expect(
      extractClientIp(
        mkLookup({ "x-forwarded-for": "1.2.3.4, 198.51.100.22", "cf-connecting-ip": "203.0.113.9" }),
        undefined,
      ),
    ).toBe("203.0.113.9");
    expect(
      extractClientIp(mkLookup({ "x-forwarded-for": "1.2.3.4, 198.51.100.22" }), undefined),
    ).toBe("198.51.100.22");
    expect(
      extractClientIp(
        mkLookup({ "x-edge-client-ip": "192.0.2.44", "cf-connecting-ip": "203.0.113.9" }),
        "x-edge-client-ip",
      ),
    ).toBe("192.0.2.44");
  });

  it("fails closed on Turnstile and email verification in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("REQUIRE_EMAIL_VERIFICATION", "");
    expect(await verifyTurnstile(null, "127.0.0.1")).toBe(false);
    expect(isEmailVerificationRequired()).toBe(true);

    vi.stubEnv("NODE_ENV", "test");
    expect(await verifyTurnstile(null, "127.0.0.1")).toBe(true);
    expect(isEmailVerificationRequired()).toBe(false);
    vi.unstubAllEnvs();
  });

  it("contains zero removed demo anchors, Drive/Docs CSP origins, or Word design residues in src/", () => {
    const bannedPatterns = [
      "/enter/ghost",
      "#apply",
      "#tailor",
      "#ghost",
      "#salary",
      "#ablab",
      "#streaks",
      "originalDocx",
      "originalName",
      "design-editor",
      "original-word",
      "drive-client",
      "apis.google.com",
      "docs.google.com",
      "drive.google.com",
      "www.googleapis.com",
    ];
    const collectFiles = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = path.join(dir, entry);
        return statSync(full).isDirectory() ? collectFiles(full) : [full];
      });
    const srcFiles = collectFiles(path.resolve("src")).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const file of srcFiles) {
      const content = readFileSync(file, "utf8");
      for (const pattern of bannedPatterns) {
        expect(content, `${file} contains removed residue ${pattern}`).not.toContain(pattern);
      }
    }
  });
});
