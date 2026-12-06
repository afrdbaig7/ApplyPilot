import { authenticateExtensionRequest } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: Request) {
  const userId = await authenticateExtensionRequest(request);
  if (!userId) {
    return Response.json({ error: "Sign in to ApplyPilot or set an extension token to sync." }, { status: 401 });
  }

  const [user, resumes, achievements, applications] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    db.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: { id: true, title: true, template: true, tailoredForId: true, body: true, createdAt: true },
    }),
    db.achievement.findMany({ where: { userId }, select: { statement: true } }),
    db.application.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, title: true, company: true, url: true, status: true, letter: true, resumeId: true },
    }),
  ]);

  return Response.json(
    {
      user,
      resumes,
      achievements: achievements.map((a) => a.statement),
      applications,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
