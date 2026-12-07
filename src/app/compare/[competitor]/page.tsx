import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { COMPETITORS } from "@/lib/compare-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ competitor: string }>;
}): Promise<Metadata> {
  const { competitor } = await params;
  const data = COMPETITORS[competitor.toLowerCase()];
  if (!data) {
    return { title: "Comparison not found — ApplyPilot", robots: { index: false, follow: false } };
  }
  return {
    title: `ApplyPilot vs ${data.name} — Factual Feature Comparison`,
    description: data.summary,
  };
}

export default async function ComparePage({
  params,
}: {
  params: Promise<{ competitor: string }>;
}) {
  const { competitor } = await params;
  const data = COMPETITORS[competitor.toLowerCase()];
  if (!data) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[960px] items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="text-base font-semibold tracking-tight text-foreground">
            ApplyPilot
          </Link>
          <Link href="/signup?next=workspace" className="rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground">
            Try ApplyPilot free
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-4 py-12 sm:px-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          Last checked {data.lastChecked} · Source:{" "}
          <a href={data.website} target="_blank" rel="noopener noreferrer" className="underline">
            {data.website}
          </a>
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          ApplyPilot vs {data.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{data.summary}</p>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/60">
              <tr>
                <th className="p-4 font-semibold">Capability</th>
                <th className="p-4 font-semibold">ApplyPilot</th>
                <th className="p-4 font-semibold">{data.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.rows.map((row) => (
                <tr key={row.capability}>
                  <td className="p-4 font-medium align-top">{row.capability}</td>
                  <td className="p-4 text-muted-foreground align-top">{row.applypilot}</td>
                  <td className="p-4 text-muted-foreground align-top">{row.competitor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Spot an outdated entry for {data.name}?{" "}
          <Link href="/contact" className="underline">
            Let us know
          </Link>{" "}
          with an updated public documentation link and we will refresh this table.
        </p>
      </main>
    </div>
  );
}
