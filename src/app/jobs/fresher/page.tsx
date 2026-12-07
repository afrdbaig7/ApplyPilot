import type { Metadata } from "next";
import { PublicJobBoard } from "@/components/public-job-board";
import { searchJobs } from "@/lib/job-search";

export async function generateMetadata(): Promise<Metadata> {
  const res = await searchJobs({ fresher: true, limit: 1 });
  return {
    title: "Fresher & Internship Jobs — ApplyPilot",
    description: "Entry-level software, data, product, and internship roles synced from company ATS boards.",
    ...(res.jobs.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function FresherJobsPage() {
  const res = await searchJobs({ fresher: true, limit: 50 });
  return (
    <PublicJobBoard
      heading="Fresher, New Grad & Internship Jobs"
      subheading="Entry-level roles, graduate programs, and internships across public Greenhouse, Lever, Ashby, and SmartRecruiters boards."
      jobs={res.jobs}
      browseHref="/jobs?fresher=1"
    />
  );
}
