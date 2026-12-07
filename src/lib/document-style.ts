export const templates = ["Classic", "Modern", "Fresher"] as const;
export type ResumeTemplate = (typeof templates)[number];

export function isSection(line: string) {
  return /^(professional summary|profile|summary|experience|work experience|employment|education|skills|technical skills|projects|certifications|achievements|languages|awards)\s*:?$/i.test(
    line.trim(),
  );
}

/**
 * Reorders sections for fresher/campus resumes so Education and Projects appear above Experience
 * while preserving a clean single-column plain-text structure.
 */
export function orderSectionsForFresher(body: string): string {
  const clean = body.replace(/\r/g, "");
  const lines = clean.split("\n");
  const blocks: { heading: string; key: string; lines: string[] }[] = [];
  let headerLines: string[] = [];
  let current: { heading: string; key: string; lines: string[] } | null = null;

  for (const line of lines) {
    if (isSection(line)) {
      const norm = line.trim().replace(/:$/, "").toLowerCase();
      let key = norm;
      if (/summary|profile/.test(norm)) key = "summary";
      else if (/education/.test(norm)) key = "education";
      else if (/projects/.test(norm)) key = "projects";
      else if (/skills/.test(norm)) key = "skills";
      else if (/experience|employment|work history/.test(norm)) key = "experience";

      current = { heading: line.trim(), key, lines: [] };
      blocks.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      headerLines.push(line);
    }
  }

  if (blocks.length === 0) return body;

  const rank: Record<string, number> = {
    summary: 1,
    education: 2,
    projects: 3,
    skills: 4,
    experience: 5,
  };

  blocks.sort((a, b) => (rank[a.key] ?? 9) - (rank[b.key] ?? 9));
  headerLines = headerLines.filter((l, idx) => idx < headerLines.length - 1 || l.trim() !== "");

  const parts = [...headerLines];
  for (const blk of blocks) {
    parts.push("", blk.heading, ...blk.lines);
  }
  return parts.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function documentLines(body: string) {
  return body.split("\f").flatMap((page, pageIndex) =>
    page
      .replace(/\r/g, "")
      .split("\n")
      .map((text, index) => ({
        text,
        heading: isSection(text),
        newPage: pageIndex > 0 && index === 0,
      })),
  );
}
