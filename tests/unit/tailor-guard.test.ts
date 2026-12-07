import { describe, expect, it } from "vitest";
import { scoreResumeReadiness } from "@/lib/ats-score";
import { mapRequirementsToEvidence } from "@/lib/tailor-evidence";
import { verifyTailoredEdit } from "@/lib/tailor-guard";

const SOURCE_RESUME = [
  "Asha Nair",
  "asha@example.test",
  "Experience",
  "Backend Developer · Acme Systems · 2023 - 2025",
  "- Built REST APIs in TypeScript and PostgreSQL cutting p95 latency by 25%",
  "Education",
  "B.Tech Computer Science · 2023",
  "Skills",
  "TypeScript, SQL, Docker",
].join("\n");

describe("tailor-guard and evidence mapping", () => {
  it("accepts truthful edits that stay grounded in source resume facts", () => {
    const guarded = verifyTailoredEdit(
      {
        section: "experience",
        before: "- Built REST APIs in TypeScript and PostgreSQL cutting p95 latency by 25%",
        after: "- Engineered TypeScript and SQL REST APIs at Acme Systems, cutting p95 latency by 25%",
        requirementIds: ["TypeScript", "SQL"],
        reason: "Highlights TypeScript and SQL with an active verb.",
      },
      SOURCE_RESUME,
    );
    expect(guarded.blocked).toBe(false);
    expect(guarded.defaultAccepted).toBe(true);
    expect(guarded.warnings).toEqual([]);
  });

  it("blocks edits that fabricate metrics, employers, or degrees", () => {
    const inflatedNumber = verifyTailoredEdit(
      {
        section: "experience",
        before: "- Built REST APIs in TypeScript and PostgreSQL cutting p95 latency by 25%",
        after: "- Built REST APIs in TypeScript cutting latency by 65% across 12 services",
        reason: "Bad metric inflation",
      },
      SOURCE_RESUME,
    );
    expect(inflatedNumber.blocked).toBe(true);
    expect(inflatedNumber.defaultAccepted).toBe(false);
    expect(inflatedNumber.warnings.join(" ")).toMatch(/65%/);

    const inventedEmployer = verifyTailoredEdit(
      {
        section: "experience",
        before: "- Built REST APIs in TypeScript and PostgreSQL cutting p95 latency by 25%",
        after: "- Built REST APIs in TypeScript at Google Cloud Labs",
        reason: "Bad employer invention",
      },
      SOURCE_RESUME,
    );
    expect(inventedEmployer.blocked).toBe(true);
    expect(inventedEmployer.warnings.join(" ")).toMatch(/Google Cloud Labs/);

    const inventedDegree = verifyTailoredEdit(
      {
        section: "summary",
        before: "B.Tech Computer Science · 2023",
        after: "MBA and PhD graduate in Computer Science",
        reason: "Bad degree claim",
      },
      SOURCE_RESUME,
    );
    expect(inventedDegree.blocked).toBe(true);
    expect(inventedDegree.warnings.join(" ")).toMatch(/mba/i);
  });

  it("flags unlisted skills with warning and never defaults them to accepted", () => {
    const unlistedSkill = verifyTailoredEdit(
      {
        section: "skills",
        before: "TypeScript, SQL, Docker",
        after: "TypeScript, SQL, Docker, Kubernetes",
        reason: "Posting mentions Kubernetes",
      },
      SOURCE_RESUME,
    );
    expect(unlistedSkill.unlistedSkills).toContain("Kubernetes");
    expect(unlistedSkill.defaultAccepted).toBe(false);
    expect(unlistedSkill.warnings.join(" ")).toContain("you do not list this; add it only if it is true");
  });

  it("maps requirements into covered, partly covered, and missing gaps", () => {
    const report = mapRequirementsToEvidence(
      {
        mustHave: ["TypeScript", "Kubernetes"],
        niceToHave: ["Docker"],
        tools: ["SQL"],
        seniority: "entry",
        responsibilities: ["Maintain REST APIs and databases"],
      },
      SOURCE_RESUME,
      ["Deployed containerized workers with Docker"],
    );

    const ts = report.items.find((i) => i.term === "TypeScript");
    const k8s = report.items.find((i) => i.term === "Kubernetes");
    const doc = report.items.find((i) => i.term === "Docker");
    expect(ts?.status).toBe("covered");
    expect(k8s?.status).toBe("missing");
    expect(k8s?.evidence).toBe("");
    expect(doc?.status).toBe("covered");
    expect(report.missingCount).toBe(1);
  });

  it("computes independent readinessScore and matchScore in scoreResumeReadiness", () => {
    const report = scoreResumeReadiness(SOURCE_RESUME, "Required: TypeScript, PostgreSQL, and Kubernetes.");
    expect(report.readinessScore).toBeGreaterThanOrEqual(80);
    expect(report.matchScore).not.toBeNull();
    expect(report.requirementCoverage?.items.some((i) => i.term === "Kubernetes" && i.status === "missing")).toBe(true);
  });
});
