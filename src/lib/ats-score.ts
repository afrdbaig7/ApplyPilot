import { overlap } from "./job-tools";
import { extractBasicRequirements } from "./tailor-basic";
import { mapRequirementsToEvidence, type EvidenceCoverageReport } from "./tailor-evidence";

export type ReadinessCheck = {
  id: string;
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  detail: string;
  lineIndex?: number;
  fixLabel?: string;
  fixedLine?: string;
};

export type ReadinessReport = {
  score: number;
  readinessScore: number;
  matchScore: number | null;
  grade: "A" | "B" | "C" | "D" | "F";
  checks: ReadinessCheck[];
  matchedKeywords: string[];
  missingKeywords: string[];
  requirementCoverage: EvidenceCoverageReport | null;
};

const WEAK_STARTS: [RegExp, string][] = [
  [/^responsible for handling/i, "Resolved"],
  [/^responsible for/i, "Owned"],
  [/^worked on/i, "Built"],
  [/^helped (?:with|to)?\s*/i, "Drove "],
  [/^assisted (?:with|in)?\s*/i, "Supported "],
  [/^involved in/i, "Contributed to"],
  [/^duties included/i, "Owned"],
  [/^tasked with/i, "Executed"],
];

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const CONTACT_RE = /(?:\+?\d[\d ()-]{7,}\d|https?:\/\/\S+|linkedin\.com|github\.com)/i;
const DATE_RE = /(?:\b(?:19|20)\d{2}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}\b)/i;

export function scoreResumeReadiness(text: string, targetDescription = ""): ReadinessReport {
  const rawLines = text.split(/\r?\n/);
  const nonEmpty = rawLines.map((l) => l.trim()).filter(Boolean);
  const checks: ReadinessCheck[] = [];

  // 1. Extractable text length (20 pts)
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const textPassed = wordCount >= 40;
  checks.push({
    id: "text",
    label: "Selectable, readable text",
    passed: textPassed,
    points: wordCount >= 40 ? 20 : wordCount > 0 ? 10 : 0,
    maxPoints: 20,
    detail:
      wordCount >= 40
        ? `${wordCount} words extracted cleanly.`
        : "Add full role descriptions and skills (at least 40 words) so parsers have context.",
  });

  // 2. Contact parseability (20 pts)
  const hasEmail = EMAIL_RE.test(text);
  const hasLinkOrPhone = CONTACT_RE.test(text);
  const contactPoints = (hasEmail ? 12 : 0) + (hasLinkOrPhone ? 8 : 0);
  checks.push({
    id: "contact",
    label: "Parseable contact details",
    passed: hasEmail && hasLinkOrPhone,
    points: contactPoints,
    maxPoints: 20,
    detail:
      hasEmail && hasLinkOrPhone
        ? "Email and phone or profile link detected in plain text."
        : !hasEmail
          ? "Include a readable email address on its own line (avoid placing contact info only inside images)."
          : "Add a phone number or LinkedIn/portfolio URL in plain text.",
  });

  // 3. Standard section structure (25 pts)
  const hasExp = /\b(experience|employment|work history)\b/i.test(text);
  const hasEdu = /\beducation\b/i.test(text);
  const hasSkills = /\bskills\b/i.test(text);
  const secCount = Number(hasExp) + Number(hasEdu) + Number(hasSkills);
  checks.push({
    id: "sections",
    label: "Standard section headings",
    passed: secCount >= 2,
    points: Math.round((secCount / 3) * 25),
    maxPoints: 25,
    detail:
      secCount === 3
        ? "Experience, Education, and Skills headings found."
        : `Missing standard headings: ${[!hasExp && "Experience", !hasEdu && "Education", !hasSkills && "Skills"].filter(Boolean).join(", ")}.`,
  });

  // 4. Date consistency (15 pts)
  const hasDates = DATE_RE.test(text);
  checks.push({
    id: "dates",
    label: "Parseable employment/education dates",
    passed: hasDates,
    points: hasDates ? 15 : 0,
    maxPoints: 15,
    detail: hasDates
      ? "Standard year / month-year date patterns detected."
      : "Include consistent years (e.g. 2022–2025 or May 2024) on roles and education.",
  });

  // 5. Bullet clarity (20 pts) — evaluates actual bullet lines, never penalizing names/companies/schools.
  let weakBulletIdx: number | undefined;
  let weakBulletFix: string | undefined;
  let weakCount = 0;
  let bulletCount = 0;
  let numberedBullets = 0;

  rawLines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (!/^[-*•]\s+/.test(trimmed)) return;
    bulletCount++;
    const content = trimmed.replace(/^[-*•]\s+/, "");
    if (/\d/.test(content)) numberedBullets++;
    const match = WEAK_STARTS.find(([re]) => re.test(content));
    if (match) {
      weakCount++;
      if (weakBulletIdx === undefined) {
        weakBulletIdx = idx;
        weakBulletFix = content.replace(match[0], match[1]).replace(/\s+/g, " ").trim();
      }
    }
  });

  const bulletPoints =
    bulletCount === 0
      ? nonEmpty.length > 0
        ? 10
        : 0
      : Math.max(4, Math.min(20, 14 + (numberedBullets > 0 ? 6 : 0) - weakCount * 4));

  checks.push({
    id: "bullets",
    label: "Action-oriented bullet points",
    passed: bulletCount > 0 && weakCount === 0,
    points: bulletPoints,
    maxPoints: 20,
    detail:
      bulletCount === 0
        ? "Use '-' or bullet points under each role so ATS parsers separate achievements cleanly."
        : weakCount > 0
          ? `${weakCount} bullet(s) open with passive phrases like "Responsible for" or "Worked on".`
          : `${bulletCount} bullet(s) checked; ${numberedBullets} include measurable figures.`,
    lineIndex: weakBulletIdx,
    fixLabel: weakBulletFix ? "Rewrite passive opener" : undefined,
    fixedLine: weakBulletFix,
  });

  const score = Math.max(0, Math.min(100, checks.reduce((sum, c) => sum + c.points, 0)));
  const grade = score >= 90 ? "A" : score >= 80 ? "B" : score >= 65 ? "C" : score >= 50 ? "D" : "F";

  const hasTarget = Boolean(targetDescription.trim());
  const matchedKeywords = hasTarget ? overlap(text, targetDescription).slice(0, 20) : [];
  const targetWords = hasTarget ? overlap(targetDescription, targetDescription) : [];
  const matchedSet = new Set(matchedKeywords);
  const missingKeywords = targetWords.filter((w) => !matchedSet.has(w)).slice(0, 15);
  const requirementCoverage = hasTarget
    ? mapRequirementsToEvidence(extractBasicRequirements(targetDescription), text)
    : null;

  return {
    score,
    readinessScore: score,
    matchScore: requirementCoverage ? requirementCoverage.matchScore : null,
    grade,
    checks,
    matchedKeywords,
    missingKeywords,
    requirementCoverage,
  };
}
