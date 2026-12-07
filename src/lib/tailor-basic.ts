import { deriveSeniority, extractSkills } from "./job-classify";
import { keywords } from "./job-tools";
import type { ExtractedRequirements } from "./prompts/tailor.v1";

const DOMAIN_TERMS = [
  "SQL",
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Java",
  "Go",
  "AWS",
  "Docker",
  "Kubernetes",
  "PostgreSQL",
  "Excel",
  "Power BI",
  "Tableau",
  "Figma",
  "Product Management",
  "Project Management",
  "Vendor Management",
  "SLA",
  "Operations",
  "Logistics",
  "Financial Modeling",
  "Accounting",
  "Sales",
  "CRM",
  "Customer Success",
  "Marketing",
  "SEO",
  "Copywriting",
  "Compliance",
  "Hiring",
  "Leadership",
  "Stakeholder Management",
  "Data Analysis",
];

/**
 * Pure, browser-safe baseline requirement extractor shared by the free landing ATS checker
 * and the server-side tailoring fallback when no external model is configured.
 */
export function extractBasicRequirements(description: string): ExtractedRequirements {
  const trimmed = description.trim();
  if (!trimmed) {
    return { mustHave: [], niceToHave: [], tools: [], seniority: "unspecified", responsibilities: [] };
  }

  const sentences = trimmed
    .split(/[\n.!?;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const mustHave: string[] = [];
  const niceToHave: string[] = [];
  const seen = new Set<string>();

  for (const sentence of sentences) {
    const isPref = /preferred|bonus|nice to have/i.test(sentence);
    const matchedTerms = DOMAIN_TERMS.filter((term) =>
      new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(sentence),
    );
    for (const term of matchedTerms) {
      const k = term.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      if (isPref) niceToHave.push(term);
      else mustHave.push(term);
    }
  }

  if (mustHave.length === 0) {
    const topWords = [...keywords(trimmed)].slice(0, 6);
    mustHave.push(...topWords);
  }

  const tools = extractSkills(trimmed);
  const { seniority } = deriveSeniority("", trimmed);
  const responsibilities = sentences.filter((s) => s.length > 20 && s.length <= 180).slice(0, 6);

  return {
    mustHave: mustHave.slice(0, 15),
    niceToHave: niceToHave.slice(0, 10),
    tools,
    seniority,
    responsibilities,
  };
}
