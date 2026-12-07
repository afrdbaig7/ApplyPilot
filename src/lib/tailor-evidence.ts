import { keywords } from "./job-tools";
import type { ExtractedRequirements } from "./prompts/tailor.v1";
import { parseStructuredResume } from "./resume-model";

export type EvidenceStatus = "covered" | "partly_covered" | "missing";

export type RequirementEvidence = {
  id: string;
  term: string;
  category: "mustHave" | "niceToHave" | "tools" | "responsibilities";
  priority: "Required" | "Preferred" | "Mentioned";
  status: EvidenceStatus;
  evidence: string;
  source: "resume" | "achievement" | "none";
};

export type EvidenceCoverageReport = {
  items: RequirementEvidence[];
  matchScore: number;
  coveredCount: number;
  partlyCoveredCount: number;
  missingCount: number;
};

function normalizeTermRe(term: string): RegExp {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
}

export function mapRequirementsToEvidence(
  extracted: ExtractedRequirements,
  resumeBody: string,
  achievements: string[] = [],
): EvidenceCoverageReport {
  const parsed = parseStructuredResume(resumeBody);
  const resumeSnippets = [
    ...parsed.summary,
    ...parsed.skills,
    ...parsed.projects,
    ...parsed.experience.flatMap((exp) => [
      `${exp.role} ${exp.company}`.trim(),
      ...exp.bullets,
    ]),
    ...resumeBody
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean),
  ].filter(Boolean);

  const uniqueResumeSnippets = [...new Set(resumeSnippets)];
  const uniqueAchievements = [...new Set(achievements.map((a) => a.trim()).filter(Boolean))];

  const rawList: {
    term: string;
    category: RequirementEvidence["category"];
    priority: RequirementEvidence["priority"];
  }[] = [
    ...extracted.mustHave.map((t) => ({ term: t, category: "mustHave" as const, priority: "Required" as const })),
    ...extracted.tools.map((t) => ({ term: t, category: "tools" as const, priority: "Required" as const })),
    ...extracted.niceToHave.map((t) => ({ term: t, category: "niceToHave" as const, priority: "Preferred" as const })),
    ...extracted.responsibilities.map((t) => ({
      term: t,
      category: "responsibilities" as const,
      priority: "Mentioned" as const,
    })),
  ];

  const seen = new Set<string>();
  const items: RequirementEvidence[] = [];

  for (const req of rawList) {
    const dedupeKey = req.term.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const exactRe = normalizeTermRe(req.term);
    const reqWords = [...keywords(req.term)];

    const exactResume = uniqueResumeSnippets.find((s) => exactRe.test(s));
    if (exactResume) {
      items.push({
        id: `req_${items.length + 1}`,
        term: req.term,
        category: req.category,
        priority: req.priority,
        status: "covered",
        evidence: exactResume,
        source: "resume",
      });
      continue;
    }

    const exactAch = uniqueAchievements.find((s) => exactRe.test(s));
    if (exactAch) {
      items.push({
        id: `req_${items.length + 1}`,
        term: req.term,
        category: req.category,
        priority: req.priority,
        status: "covered",
        evidence: exactAch,
        source: "achievement",
      });
      continue;
    }

    let bestSnippet = "";
    let bestSource: "resume" | "achievement" | "none" = "none";
    let bestRatio = 0;

    if (reqWords.length > 0) {
      const scanPool: [string, "resume" | "achievement"][] = [
        ...uniqueResumeSnippets.map((s) => [s, "resume"] as [string, "resume"]),
        ...uniqueAchievements.map((s) => [s, "achievement"] as [string, "achievement"]),
      ];
      for (const [snippet, src] of scanPool) {
        const snippetWords = keywords(snippet);
        const hits = reqWords.filter((w) => snippetWords.has(w)).length;
        const ratio = hits / reqWords.length;
        if (hits > 0 && ratio > bestRatio) {
          bestRatio = ratio;
          bestSnippet = snippet;
          bestSource = src;
        }
      }
    }

    const status: EvidenceStatus =
      bestRatio >= 0.6 ? "covered" : bestRatio > 0 ? "partly_covered" : "missing";

    items.push({
      id: `req_${items.length + 1}`,
      term: req.term,
      category: req.category,
      priority: req.priority,
      status,
      evidence: status === "missing" ? "" : bestSnippet,
      source: status === "missing" ? "none" : bestSource,
    });
  }

  let totalWeight = 0;
  let earnedWeight = 0;
  let coveredCount = 0;
  let partlyCoveredCount = 0;
  let missingCount = 0;

  for (const item of items) {
    const w = item.priority === "Required" ? 2 : 1;
    totalWeight += w;
    if (item.status === "covered") {
      coveredCount++;
      earnedWeight += w;
    } else if (item.status === "partly_covered") {
      partlyCoveredCount++;
      earnedWeight += w * 0.5;
    } else {
      missingCount++;
    }
  }

  const matchScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  return {
    items,
    matchScore,
    coveredCount,
    partlyCoveredCount,
    missingCount,
  };
}
