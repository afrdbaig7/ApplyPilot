import { describe, expect, it } from "vitest";
import { classifyJob } from "@/lib/job-classify";
import { extractResumeSkillSet, scoreJobMatch } from "@/lib/job-match";
import { CURATED_SOURCES, sanitizeJobHtml, stripHtml } from "@/lib/jobs";

describe("job-classify across 30 real job titles", () => {
  const cases: {
    title: string;
    location: string;
    description?: string;
    isFresher: boolean;
    seniority: string;
    remote: boolean;
    country: string;
    employmentType: string;
  }[] = [
    { title: "Software Engineer Intern", location: "Bengaluru, India", isFresher: true, seniority: "intern", remote: false, country: "India", employmentType: "internship" },
    { title: "Summer Intern - Product Design", location: "Remote - India", isFresher: true, seniority: "intern", remote: true, country: "India", employmentType: "internship" },
    { title: "Graduate Software Engineer", location: "Hyderabad", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "New Grad Backend Engineer (2026)", location: "San Francisco, CA", isFresher: true, seniority: "entry", remote: false, country: "United States", employmentType: "full-time" },
    { title: "SDE 1 - Frontend (React, TypeScript)", location: "Pune, India", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "Junior Data Analyst", location: "Mumbai, Maharashtra", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "Associate Product Manager", location: "Gurugram", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "Entry Level QA Engineer", location: "Noida, NCR", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "Campus Trainee Engineer", location: "Chennai", isFresher: true, seniority: "intern", remote: false, country: "India", employmentType: "internship" },
    { title: "Apprentice Site Reliability Engineer", location: "London, UK", isFresher: true, seniority: "intern", remote: false, country: "United Kingdom", employmentType: "internship" },
    { title: "Backend Software Engineer", location: "Remote", description: "0-2 years experience with Python and PostgreSQL.", isFresher: true, seniority: "entry", remote: true, country: "Global", employmentType: "full-time" },
    { title: "Full Stack Developer", location: "Remote (Anywhere)", description: "Build Node.js and React services.", isFresher: false, seniority: "mid", remote: true, country: "Global", employmentType: "full-time" },
    { title: "Software Engineer II", location: "Bengaluru", isFresher: false, seniority: "mid", remote: false, country: "India", employmentType: "full-time" },
    { title: "Platform Engineer", location: "Toronto, Canada", isFresher: false, seniority: "mid", remote: false, country: "Canada", employmentType: "full-time" },
    { title: "DevOps Engineer", location: "Berlin, Germany", isFresher: false, seniority: "mid", remote: false, country: "Germany", employmentType: "full-time" },
    { title: "Senior Software Engineer - Distributed Systems", location: "Remote, US", isFresher: false, seniority: "senior", remote: true, country: "United States", employmentType: "full-time" },
    { title: "Sr. Frontend Engineer (Next.js)", location: "New York, NY", isFresher: false, seniority: "senior", remote: false, country: "United States", employmentType: "full-time" },
    { title: "Lead Data Scientist", location: "Singapore", isFresher: false, seniority: "senior", remote: false, country: "Singapore", employmentType: "full-time" },
    { title: "SDE III - Payments", location: "Bengaluru", isFresher: false, seniority: "senior", remote: false, country: "India", employmentType: "full-time" },
    { title: "Staff Security Engineer", location: "Austin, Texas", isFresher: false, seniority: "lead", remote: false, country: "United States", employmentType: "full-time" },
    { title: "Principal Solutions Architect", location: "Remote", isFresher: false, seniority: "lead", remote: true, country: "Global", employmentType: "full-time" },
    { title: "Engineering Manager, Growth", location: "Delhi NCR", isFresher: false, seniority: "lead", remote: false, country: "India", employmentType: "full-time" },
    { title: "Director of Engineering", location: "Seattle, WA", isFresher: false, seniority: "lead", remote: false, country: "United States", employmentType: "full-time" },
    { title: "Contract Frontend Consultant", location: "Remote - UK", isFresher: false, seniority: "mid", remote: true, country: "United Kingdom", employmentType: "contract" },
    { title: "Part-Time Technical Writer", location: "Remote", isFresher: false, seniority: "mid", remote: true, country: "Global", employmentType: "part-time" },
    { title: "Fresher Software Developer", location: "Ahmedabad", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "Machine Learning Intern", location: "Kochi, India", description: "PyTorch, Python, and LLM evals.", isFresher: true, seniority: "intern", remote: false, country: "India", employmentType: "internship" },
    { title: "Analyst I, Business Intelligence", location: "Kolkata", isFresher: true, seniority: "entry", remote: false, country: "India", employmentType: "full-time" },
    { title: "Android Engineer (Kotlin)", location: "Jaipur", isFresher: false, seniority: "mid", remote: false, country: "India", employmentType: "full-time" },
    { title: "Staff Machine Learning Engineer", location: "San Francisco, CA", description: "PyTorch, Kubernetes, AWS", isFresher: false, seniority: "lead", remote: false, country: "United States", employmentType: "full-time" },
  ];

  it("derives isFresher, seniority, remote, country, employmentType accurately for 30 titles", () => {
    expect(cases).toHaveLength(30);
    for (const c of cases) {
      const result = classifyJob({ title: c.title, location: c.location, description: c.description });
      expect(result.isFresher, c.title).toBe(c.isFresher);
      expect(result.seniority, c.title).toBe(c.seniority);
      expect(result.remote, c.title).toBe(c.remote);
      expect(result.country, c.title).toBe(c.country);
      expect(result.employmentType, c.title).toBe(c.employmentType);
    }
  });

  it("extracts technical and domain skills accurately", () => {
    const out = classifyJob({
      title: "SDE 1 - Full Stack",
      location: "Bengaluru, India (Remote)",
      description: "Looking for TypeScript, React, Next.js, Node.js, PostgreSQL, Docker, and AWS.",
    });
    expect(out.skills).toEqual(
      expect.arrayContaining(["TypeScript", "React", "Next.js", "Node.js", "SQL", "Docker", "AWS"]),
    );
    expect(out.remote).toBe(true);
    expect(out.isFresher).toBe(true);
    expect(out.country).toBe("India");
  });

  it("scores resume-to-job match cleanly and formats match reasons", () => {
    const profile = extractResumeSkillSet(
      "Asha Nair\n\nExperience\nBackend Developer · 2024\n- Built APIs using TypeScript, React, and PostgreSQL\n\nSkills\nTypeScript, React, SQL, Docker",
    );
    const match = scoreJobMatch(profile, {
      title: "Full Stack Engineer",
      skills: ["TypeScript", "React", "SQL", "Kubernetes"],
      description: "TypeScript and SQL backend",
    });
    expect(match.score).toBeGreaterThan(50);
    expect(match.matchedSkills).toEqual(["TypeScript", "React", "SQL"]);
    expect(match.reason).toContain("matches TypeScript");
  });

  it("sanitizes unsafe scripts and event handlers from HTML job descriptions while extracting clean text", () => {
    const dirty = '<p>Hello <strong>World</strong></p><script>alert(1)</script><a href="javascript:bad()" onclick="steal()">Link</a>';
    const safe = sanitizeJobHtml(dirty);
    expect(safe).not.toContain("<script>");
    expect(safe).not.toContain("onclick");
    expect(safe).not.toContain("javascript:");
    expect(stripHtml(safe)).toContain("Hello World");
  });

  it("ships 50+ unique curated ATS sources", () => {
    const keys = new Set(CURATED_SOURCES.map((s) => `${s.source}:${s.slug}`));
    expect(CURATED_SOURCES.length).toBeGreaterThanOrEqual(50);
    expect(keys.size).toBe(CURATED_SOURCES.length);
  });
});
