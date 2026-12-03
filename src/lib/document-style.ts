export const templates = ["Classic", "Modern"] as const;
export function isSection(line: string) {
  return /^(professional summary|profile|summary|experience|work experience|employment|education|skills|technical skills|projects|certifications|achievements|languages|awards)\s*:?$/i.test(line.trim());
}
export function documentLines(body: string) {
  return body.split("\f").flatMap((page, pageIndex) =>
    page.replace(/\r/g, "").split("\n").map((text, index) => ({
      text, heading: isSection(text), newPage: pageIndex > 0 && index === 0,
    }))
  );
}
