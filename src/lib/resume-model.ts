export type ResumeExperience = {
  company: string;
  role: string;
  dates: string;
  bullets: string[];
};

export type ResumeEducation = {
  school: string;
  degree: string;
  dates: string;
};

export type StructuredResume = {
  contact: {
    name: string;
    email: string;
    phone: string;
    links: string[];
  };
  summary: string[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  skills: string[];
  projects: string[];
};

const SECTION_RE = /^(summary|profile|experience|work experience|employment|education|skills|projects|certifications)\b[:\s]*$/i;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d[\d ()-]{7,}\d)/;
const URL_RE = /https?:\/\/\S+/i;
const DATE_RE = /(?:\b(?:19|20)\d{2}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}\b|present|current)/i;

export function parseStructuredResume(text: string): StructuredResume {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const structured: StructuredResume = {
    contact: { name: "", email: "", phone: "", links: [] },
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
  };

  let section: "header" | "summary" | "experience" | "education" | "skills" | "projects" = "header";
  let currentExp: ResumeExperience | null = null;

  for (const line of lines) {
    const cleanHeading = line.replace(/[:\s]+$/, "").toLowerCase();
    if (SECTION_RE.test(line)) {
      if (cleanHeading.includes("experience") || cleanHeading === "employment") section = "experience";
      else if (cleanHeading === "education") section = "education";
      else if (cleanHeading === "skills") section = "skills";
      else if (cleanHeading === "projects") section = "projects";
      else if (cleanHeading === "summary" || cleanHeading === "profile") section = "summary";
      continue;
    }

    if (section === "header") {
      const email = line.match(EMAIL_RE)?.[0];
      const phone = line.match(PHONE_RE)?.[0];
      const link = line.match(URL_RE)?.[0];
      if (email && !structured.contact.email) structured.contact.email = email;
      if (phone && !structured.contact.phone) structured.contact.phone = phone;
      if (link) structured.contact.links.push(link);
      if (!email && !link && !structured.contact.name && line.length < 70) {
        structured.contact.name = line;
      } else if (!email && !phone && !link) {
        structured.summary.push(line);
      }
      continue;
    }

    if (section === "summary") {
      structured.summary.push(line.replace(/^[-*•]\s*/, ""));
      continue;
    }

    if (section === "skills") {
      const items = line
        .replace(/^[-*•]\s*/, "")
        .split(/[,;|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      structured.skills.push(...items);
      continue;
    }

    if (section === "projects") {
      structured.projects.push(line.replace(/^[-*•]\s*/, ""));
      continue;
    }

    if (section === "education") {
      const dates = line.match(DATE_RE)?.[0] ?? "";
      structured.education.push({ school: line, degree: "", dates });
      continue;
    }

    if (section === "experience") {
      const isBullet = /^[-*•]\s+/.test(line);
      if (!isBullet && (DATE_RE.test(line) || !currentExp || line.includes("·") || line.includes("|"))) {
        const dates = line.match(DATE_RE)?.[0] ?? "";
        const [rolePart, companyPart] = line.split(/\s*(?:@|\bat\b|\||·)\s*/i);
        currentExp = {
          role: (rolePart || line).trim(),
          company: (companyPart || "").trim(),
          dates,
          bullets: [],
        };
        structured.experience.push(currentExp);
      } else {
        const bullet = line.replace(/^[-*•]\s*/, "");
        if (!currentExp) {
          currentExp = { role: "Experience", company: "", dates: "", bullets: [] };
          structured.experience.push(currentExp);
        }
        currentExp.bullets.push(bullet);
      }
    }
  }

  return structured;
}

export function formatStructuredResume(data: StructuredResume): string {
  const parts: string[] = [];
  if (data.contact.name) parts.push(data.contact.name);
  const contactLine = [data.contact.email, data.contact.phone, ...data.contact.links].filter(Boolean).join(" · ");
  if (contactLine) parts.push(contactLine);
  if (data.summary.length) {
    parts.push("", "Summary", ...data.summary);
  }
  if (data.experience.length) {
    parts.push("", "Experience");
    for (const exp of data.experience) {
      const header = [exp.role, exp.company, exp.dates].filter(Boolean).join(" · ");
      if (header) parts.push(header);
      for (const b of exp.bullets) parts.push(`- ${b}`);
    }
  }
  if (data.education.length) {
    parts.push("", "Education");
    for (const edu of data.education) {
      parts.push([edu.school, edu.degree, edu.dates].filter(Boolean).join(" · "));
    }
  }
  if (data.skills.length) {
    parts.push("", "Skills", data.skills.join(", "));
  }
  if (data.projects.length) {
    parts.push("", "Projects", ...data.projects.map((p) => `- ${p}`));
  }
  return parts.join("\n").trim();
}

export function safeExportFilename(userName: string | null | undefined, resumeTitle: string) {
  const slug = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
  const combined = [userName ? slug(userName) : "", slug(resumeTitle)].filter(Boolean).join("-");
  return combined || "resume";
}
