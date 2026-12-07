import { extractSkills } from "./job-classify";

export type GuardedTailorEdit = {
  id: string;
  section: "summary" | "experience" | "skills" | "projects";
  before: string;
  after: string;
  requirementIds: string[];
  reason: string;
  blocked: boolean;
  defaultAccepted: boolean;
  warnings: string[];
  unlistedSkills: string[];
};

const DEGREE_TOKENS = [
  "b.tech",
  "btech",
  "m.tech",
  "mtech",
  "b.e.",
  "b.s.",
  "b.sc",
  "m.s.",
  "m.sc",
  "mba",
  "ph.d",
  "phd",
  "bachelor",
  "master",
  "doctorate",
  "aws certified",
  "pmp",
  "cpa",
];

function extractNumericTokens(text: string): string[] {
  return [...new Set((text.match(/\d+(?:[.,]\d+)?%?/g) ?? []).map((n) => n.trim()))];
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractCompanyOrTitleClaims(text: string): string[] {
  const claims: string[] = [];
  const atMatches = text.matchAll(/(?:\bat\s+|@\s*|\|\s*)([A-Z][A-Za-z0-9&.-]*(?:\s+[A-Z][A-Za-z0-9&.-]*){0,3})/g);
  for (const m of atMatches) {
    if (m[1]) claims.push(m[1].trim());
  }
  const incMatches = text.matchAll(/\b([A-Z][A-Za-z0-9&.-]+(?:\s+[A-Z][A-Za-z0-9&.-]+)*\s+(?:Inc|Corp|LLC|Ltd|Technologies|Labs|Systems))\b/g);
  for (const m of incMatches) {
    if (m[1]) claims.push(m[1].trim());
  }
  return [...new Set(claims)];
}

export function verifyGeneratedDraftText(
  candidateText: string,
  sourceResume: string,
  achievements: string[] = [],
): {
  blocked: boolean;
  warnings: string[];
  unlistedSkills: string[];
} {
  const sourceContext = `${sourceResume}\n${achievements.join("\n")}`;
  const sourceLower = sourceContext.toLowerCase();
  const warnings: string[] = [];
  let blocked = false;

  // 1. Every metric, count, percentage, or year must exist in sourceContext.
  const sourceNumbers = new Set(extractNumericTokens(sourceContext));
  const newNumbers = extractNumericTokens(candidateText).filter((num) => {
    const cleanNum = num.replace(/%$/, "");
    return !sourceNumbers.has(num) && !sourceNumbers.has(cleanNum);
  });
  if (newNumbers.length > 0) {
    blocked = true;
    warnings.push(`Introduces number(s) not present in your source resume: ${newNumbers.join(", ")}.`);
  }

  // 2. Degrees / formal credentials cannot be invented.
  const afterLower = candidateText.toLowerCase();
  const inventedDegrees = DEGREE_TOKENS.filter((deg) => {
    const re = new RegExp(`\\b${escapeRegex(deg)}\\b`, "i");
    return re.test(afterLower) && !re.test(sourceLower);
  });
  if (inventedDegrees.length > 0) {
    blocked = true;
    warnings.push(`Introduces credential/degree not in your source resume: ${inventedDegrees.join(", ")}.`);
  }

  // 3. Employer / organization claims (`at <Company>`, `<Name> Inc/Labs/Systems`).
  const newEntities = extractCompanyOrTitleClaims(candidateText).filter(
    (entity) => !sourceLower.includes(entity.toLowerCase()),
  );
  if (newEntities.length > 0) {
    blocked = true;
    warnings.push(`Introduces organization/employer not in your source resume: ${newEntities.join(", ")}.`);
  }

  // 4. Unlisted technical skills: warn and never accept by default.
  const sourceSkillSet = new Set(extractSkills(sourceContext).map((s) => s.toLowerCase()));
  const candidateSkills = extractSkills(candidateText);
  const unlistedSkills = candidateSkills.filter((skill) => {
    const lower = skill.toLowerCase();
    if (sourceSkillSet.has(lower)) return false;
    const exactWordRe = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(lower)}(?:$|[^a-z0-9])`, "i");
    return !exactWordRe.test(sourceContext);
  });

  if (unlistedSkills.length > 0) {
    warnings.push(
      `${unlistedSkills.join(", ")}: you do not list this; add it only if it is true.`,
    );
  }

  return { blocked, warnings, unlistedSkills };
}

export function verifyTailoredEdit(
  edit: {
    id?: string;
    section: "summary" | "experience" | "skills" | "projects";
    before: string;
    after: string;
    requirementIds?: string[];
    reason: string;
  },
  sourceResume: string,
  achievements: string[] = [],
  index = 0,
): GuardedTailorEdit {
  const check = verifyGeneratedDraftText(edit.after, sourceResume, achievements);
  const warnings = [...check.warnings];
  let blocked = check.blocked;

  // Verify `before` actually matches a line/snippet in the source resume so phantom edits are caught.
  const beforeClean = edit.before.trim().replace(/^[-*•]\s+/, "");
  if (beforeClean && !sourceResume.toLowerCase().includes(beforeClean.toLowerCase())) {
    blocked = true;
    warnings.push("Original 'before' text was not found in the selected resume version.");
  }

  const defaultAccepted = !blocked && check.unlistedSkills.length === 0;

  return {
    id: edit.id || `edit_${index + 1}`,
    section: edit.section,
    before: edit.before,
    after: edit.after,
    requirementIds: edit.requirementIds ?? [],
    reason: edit.reason,
    blocked,
    defaultAccepted,
    warnings,
    unlistedSkills: check.unlistedSkills,
  };
}
