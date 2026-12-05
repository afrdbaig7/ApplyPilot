import { createHash } from "node:crypto";
import { keywords } from "./job-tools";

export type RequirementItem = {
  term: string;
  priority: "Required" | "Preferred" | "Mentioned";
  evidence: string;
};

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

export function hashDescription(description: string) {
  return createHash("sha256").update(description.trim()).digest("hex");
}

export function requirements(description: string, body: string): RequirementItem[] {
  const lines = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const sentences = description
    .split(/[\n.!?;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 3);

  const items: RequirementItem[] = [];
  const seen = new Set<string>();

  for (const sentence of sentences) {
    const priority: RequirementItem["priority"] = /preferred|bonus|nice to have/i.test(sentence)
      ? "Preferred"
      : /required|must|essential|minimum/i.test(sentence)
        ? "Required"
        : "Mentioned";

    const matchedTerms = DOMAIN_TERMS.filter((term) =>
      new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(sentence)
    );

    if (matchedTerms.length > 0) {
      for (const term of matchedTerms) {
        const key = term.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const termRe = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        items.push({
          term,
          priority,
          evidence: lines.find((line) => termRe.test(line)) ?? "",
        });
      }
    } else {
      const sentenceWords = [...keywords(sentence)];
      if (!sentenceWords.length) continue;
      const key = sentence.toLowerCase().slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);

      let bestLine = "";
      let bestHits = 0;
      for (const line of lines) {
        const lineWords = keywords(line);
        const hits = sentenceWords.filter((w) => lineWords.has(w)).length;
        if (hits > bestHits) {
          bestHits = hits;
          bestLine = line;
        }
      }
      items.push({
        term: sentence.slice(0, 140),
        priority,
        evidence: bestHits >= 1 ? bestLine : "",
      });
    }
    if (items.length >= 30) break;
  }

  return items;
}

export function writingSuggestions(body: string) {
  return body.split(/\r?\n/).flatMap((before, index) => {
    const after = before
      .replace(/responsible for managing/i, "Managed")
      .replace(/responsible for developing/i, "Developed")
      .replace(/responsible for building/i, "Built")
      .replace(/responsible for/i, "Owned")
      .replace(/worked on the development of/i, "Developed")
      .replace(/worked on/i, "Built")
      .replace(/in order to/gi, "to");
    return before !== after ? [{ before, after, index }] : [];
  });
}
