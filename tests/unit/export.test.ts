import { describe, expect, it } from "vitest";
import { orderSectionsForFresher } from "@/lib/document-style";
import { renderResumePdf } from "@/lib/export-document";

describe("one-page auto-fit PDF & fresher template", () => {
  it("places Education and Projects above Experience in the Fresher template", () => {
    const raw = [
      "Asha Nair",
      "asha@example.test",
      "Experience",
      "Intern · Acme · 2024",
      "- Built dashboard widgets",
      "Education",
      "B.Tech CS · 2025",
      "Projects",
      "- ApplyPilot job matching tool",
      "Skills",
      "TypeScript, React, SQL",
    ].join("\n");

    const ordered = orderSectionsForFresher(raw);
    expect(ordered.indexOf("Education")).toBeLessThan(ordered.indexOf("Projects"));
    expect(ordered.indexOf("Projects")).toBeLessThan(ordered.indexOf("Experience"));
  });

  it("auto-fits medium resumes onto one page and reports long sections when content exceeds floor", async () => {
    const singlePageCandidate = [
      "Asha Nair",
      "asha@example.test · Bengaluru",
      "Experience",
      ...Array.from({ length: 42 }, (_, i) => `- Delivered engineering milestone ${i + 1} using TypeScript and SQL`),
    ].join("\n");

    const fitted = await renderResumePdf(singlePageCandidate, "Fresher");
    expect(Buffer.from(fitted.bytes.subarray(0, 4)).toString()).toBe("%PDF");
    expect(fitted.pageCount).toBe(1);
    expect(fitted.trimAdvice).toBe("");

    const multiPageCandidate = [
      "Asha Nair",
      "Experience",
      ...Array.from({ length: 120 }, (_, i) => `- Built distributed service ${i + 1} with observability and automated retries`),
      "Education",
      "B.Tech CS · 2024",
    ].join("\n");

    const overflowed = await renderResumePdf(multiPageCandidate, "Classic");
    expect(overflowed.pageCount).toBeGreaterThan(1);
    expect(overflowed.trimAdvice).toContain("Experience");
  });
});
