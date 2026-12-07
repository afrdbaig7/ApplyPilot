import { headers } from "next/headers";
import { allowAttempt, extractClientIp } from "@/lib/accounts";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { searchJobs } from "@/lib/job-search";

export async function GET(request: Request) {
  const userId = await getSessionUserId();

  if (!userId) {
    const hdrs = await headers();
    const ip = extractClientIp((name) => hdrs.get(name));
    const ok = await allowAttempt(`jobs_api:${ip}`, 120, 60_000);
    if (!ok) {
      return Response.json({ error: "Too many job search requests. Please wait a minute." }, { status: 429 });
    }
  }

  const sp = new URL(request.url).searchParams;
  const q = sp.get("q") ?? undefined;
  const country = sp.get("country") ?? undefined;
  const remote = sp.get("remote") === "1" || sp.get("remote") === "true";
  const fresher = sp.get("fresher") === "1" || sp.get("fresher") === "true";
  const company = sp.get("company") ?? undefined;
  const companySlug = sp.get("companySlug") ?? undefined;
  const daysRaw = Number(sp.get("days") || "0");
  const days = Number.isFinite(daysRaw) && daysRaw > 0 ? daysRaw : undefined;
  const sort = sp.get("sort") === "match" ? "match" : "recent";
  const cursor = sp.get("cursor") ?? undefined;
  const limitRaw = Number(sp.get("limit") || "25");
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 50) : 25;

  let resumeBody: string | null = null;
  let savedUrls: string[] = [];

  if (userId) {
    const [latestResume, apps] = await Promise.all([
      db.resume.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { body: true },
      }),
      db.application.findMany({
        where: { userId, archived: false },
        select: { url: true },
      }),
    ]);
    resumeBody = latestResume?.body ?? null;
    savedUrls = apps.map((a) => a.url);
  }

  const result = await searchJobs({
    q,
    country,
    remote,
    fresher,
    company,
    companySlug,
    days,
    sort,
    cursor,
    limit,
    resumeBody,
  });

  return Response.json({
    ...result,
    hasResume: Boolean(resumeBody),
    savedUrls,
  });
}
