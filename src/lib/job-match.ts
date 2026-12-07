import { extractSkills } from "./job-classify";
import { keywords } from "./job-tools";
import { parseStructuredResume } from "./resume-model";

export type ResumeSkillProfile = {
  canonicalSkills: Set<string>;
  canonicalSkillLower: Set<string>;
  keywordSet: Set<string>;
};

export type JobMatchResult = {
  score: number;
  matchedSkills: string[];
  reason: string;
};

export function extractResumeSkillSet(resumeBody: string): ResumeSkillProfile {
  const parsed = parseStructuredResume(resumeBody);
  const fullText = [
    ...parsed.summary,
    ...parsed.skills,
    ...parsed.projects,
    ...parsed.experience.flatMap((exp) => [exp.role, exp.company, ...exp.bullets]),
  ].join("\n");

  const detected = extractSkills(fullText);
  const listedSkills = parsed.skills
    .flatMap((line) => line.split(/[,;|/]/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 40);

  const canonicalSkills = new Set([...detected, ...listedSkills]);
  const canonicalSkillLower = new Set([...canonicalSkills].map((s) => s.toLowerCase()));
  const keywordSet = keywords(fullText);

  return { canonicalSkills, canonicalSkillLower, keywordSet };
}

function formatSkillList(skills: string[]): string {
  if (skills.length === 0) return "";
  if (skills.length === 1) return `matches ${skills[0]}`;
  if (skills.length === 2) return `matches ${skills[0]} and ${skills[1]}`;
  return `matches ${skills[0]}, ${skills[1]}, and ${skills[2]}`;
}

export function scoreJobMatch(
  profile: ResumeSkillProfile,
  job: { title: string; skills: string[]; description: string },
): JobMatchResult {
  const jobSkills = job.skills.length > 0 ? job.skills : extractSkills(`${job.title}\n${job.description}`);
  const matchedSkills: string[] = [];

  for (const skill of jobSkills) {
    const lower = skill.toLowerCase();
    if (profile.canonicalSkillLower.has(lower) || profile.keywordSet.has(lower)) {
      matchedSkills.push(skill);
    }
  }

  const titleWords = [...keywords(job.title)];
  const matchedTitleWords = titleWords.filter((w) => profile.keywordSet.has(w));

  const skillRatio = jobSkills.length > 0 ? matchedSkills.length / Math.max(jobSkills.length, 3) : 0;
  const titleRatio = titleWords.length > 0 ? matchedTitleWords.length / Math.max(titleWords.length, 2) : 0;
  const rawScore = Math.round(skillRatio * 75 + titleRatio * 25);
  const score = Math.max(0, Math.min(100, rawScore));

  let reason = formatSkillList(matchedSkills.slice(0, 3));
  if (!reason && matchedTitleWords.length > 0) {
    reason = formatSkillList(matchedTitleWords.slice(0, 2));
  }
  if (!reason) {
    reason = "browse role details for fit";
  }

  return {
    score,
    matchedSkills,
    reason,
  };
}
