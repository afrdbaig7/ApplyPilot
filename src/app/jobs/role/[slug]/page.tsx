import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicJobBoard } from "@/components/public-job-board";
import { searchJobs } from "@/lib/job-search";

function formatRoleTitle(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await searchJobs({ roleSlug: slug, limit: 1 });
  const roleLabel = formatRoleTitle(slug);
  if (result.jobs.length === 0) {
    return { title: `${roleLabel} Jobs — ApplyPilot`, robots: { index: false, follow: false } };
  }
  return {
    title: `${roleLabel} Jobs — ApplyPilot`,
    description: `Open ${roleLabel} positions synced from public company ATS boards.`,
  };
}

export default async function RoleJobsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await searchJobs({ roleSlug: slug, limit: 50 });
  if (result.jobs.length === 0) {
    notFound();
  }
  const roleLabel = formatRoleTitle(slug);
  return (
    <PublicJobBoard
      heading={`${roleLabel} Jobs`}
      subheading={`${result.jobs.length} active ${roleLabel.toLowerCase()} openings synced from company ATS boards.`}
      jobs={result.jobs}
      browseHref={`/jobs?q=${encodeURIComponent(roleLabel)}`}
    />
  );
}
