import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicJobBoard } from "@/components/public-job-board";
import { searchJobs } from "@/lib/job-search";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await searchJobs({ companySlug: slug, limit: 1 });
  if (result.jobs.length === 0) {
    return { title: "Jobs not found — ApplyPilot", robots: { index: false, follow: false } };
  }
  const company = result.jobs[0].company;
  return {
    title: `${company} Open Roles — ApplyPilot`,
    description: `Active engineering, product, and fresher roles at ${company}, synced from the employer's public ATS board.`,
  };
}

export default async function CompanyJobsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await searchJobs({ companySlug: slug, limit: 50 });
  if (result.jobs.length === 0) {
    notFound();
  }
  const company = result.jobs[0].company;
  return (
    <PublicJobBoard
      heading={`${company} Open Jobs`}
      subheading={`${result.jobs.length} active roles synced directly from ${company}'s public ATS board.`}
      jobs={result.jobs}
      browseHref={`/jobs?company=${encodeURIComponent(company)}`}
    />
  );
}
