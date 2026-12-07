import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { parseStructuredResume } from "@/lib/resume-model";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await db.profile.findUnique({
    where: { slug: slug.toLowerCase() },
    include: { user: { select: { name: true } } },
  });

  if (!profile || !profile.enabled) {
    return {
      title: "Profile unavailable — ApplyPilot",
      robots: { index: false, follow: false },
    };
  }

  const displayName = profile.user.name || slug;
  return {
    title: `${displayName}${profile.headline ? ` — ${profile.headline}` : ""} · ApplyPilot`,
    description: profile.bio || `Candidate profile shared via ApplyPilot.`,
    robots: profile.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await db.profile.findUnique({
    where: { slug: slug.toLowerCase() },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          resumes: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, title: true } },
        },
      },
    },
  });

  if (!profile || !profile.enabled) {
    notFound();
  }

  const resume = profile.user.resumes[0];
  const structured = resume ? parseStructuredResume(resume.body) : null;
  const show = new Set(profile.visibleSections);
  const displayName = profile.user.name || structured?.contact.name || slug;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[820px] items-center justify-between px-5 py-3.5">
          <Link href="/" className="text-sm font-semibold text-foreground">
            ApplyPilot
          </Link>
          <span className="text-xs text-muted-foreground">Candidate profile</span>
        </div>
      </header>

      <main className="mx-auto max-w-[820px] space-y-6 px-5 py-12">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">{displayName}</h1>
          {profile.headline && <p className="mt-1 text-base text-muted-foreground">{profile.headline}</p>}
          {profile.bio && <p className="mt-3 text-sm leading-relaxed text-foreground/85">{profile.bio}</p>}

          {(profile.showEmail || (profile.showPhone && structured?.contact.phone) || structured?.contact.links.length) ? (
            <div className="mt-4 flex flex-wrap gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
              {profile.showEmail && <span>Email: {profile.user.email}</span>}
              {profile.showPhone && structured?.contact.phone && <span>Phone: {structured.contact.phone}</span>}
              {structured?.contact.links.map((link) => (
                <a key={link} href={link} target="_blank" rel="noopener noreferrer" className="underline">
                  {link}
                </a>
              ))}
            </div>
          ) : null}
        </section>

        {structured && show.has("summary") && structured.summary.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Summary</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-foreground/85">{structured.summary.join("\n")}</p>
          </section>
        )}

        {structured && show.has("experience") && structured.experience.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <h2 className="text-lg font-semibold">Experience</h2>
            {structured.experience.map((exp, idx) => (
              <div key={idx}>
                <p className="font-medium text-foreground">
                  {exp.role} {exp.company ? `· ${exp.company}` : ""}
                </p>
                {exp.dates && <p className="text-xs text-muted-foreground">{exp.dates}</p>}
                {exp.bullets.length > 0 && (
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm text-foreground/85">
                    {exp.bullets.map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {structured && show.has("projects") && structured.projects.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Projects</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground/85">
              {structured.projects.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </section>
        )}

        {structured && show.has("education") && structured.education.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6 space-y-2">
            <h2 className="text-lg font-semibold">Education</h2>
            {structured.education.map((edu, idx) => (
              <p key={idx} className="text-sm text-foreground/85">
                {edu.degree} {edu.school ? `· ${edu.school}` : ""} {edu.dates ? `(${edu.dates})` : ""}
              </p>
            ))}
          </section>
        )}

        {structured && show.has("skills") && structured.skills.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Skills</h2>
            <p className="mt-2 text-sm text-foreground/85">{structured.skills.join(", ")}</p>
          </section>
        )}
      </main>
    </div>
  );
}
