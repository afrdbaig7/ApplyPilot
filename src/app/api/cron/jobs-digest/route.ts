import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { sendJobDigestEmail } from "@/lib/email";
import { searchJobs } from "@/lib/job-search";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

  if (!secret || token.length !== secret.length || !timingSafeEqual(Buffer.from(token), Buffer.from(secret))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const due = await db.savedSearch.findMany({
    where: {
      frequency: "weekly",
      OR: [{ lastSentAt: null }, { lastSentAt: { lte: sevenDaysAgo } }],
    },
    include: { user: { select: { email: true } } },
    take: 100,
  });

  const origin = (process.env.NEXTAUTH_URL || "https://applypilot.app").replace(/\/$/, "");
  let digestsSent = 0;

  for (const item of due) {
    try {
      const daysSince = item.lastSentAt
        ? Math.max(1, Math.ceil((now.getTime() - item.lastSentAt.getTime()) / (24 * 60 * 60 * 1000)))
        : 7;

      const results = await searchJobs({
        q: item.query || undefined,
        country: item.country || undefined,
        remote: item.remote,
        fresher: item.fresher,
        days: daysSince,
        limit: 10,
      });

      if (results.jobs.length > 0) {
        const label =
          [item.query || "All roles", item.country, item.remote ? "Remote" : "", item.fresher ? "Fresher" : ""]
            .filter(Boolean)
            .join(" · ");
        await sendJobDigestEmail(
          item.user.email,
          label,
          results.jobs.map((j) => ({
            title: j.title,
            company: j.company,
            location: j.location,
            url: j.url,
          })),
          `${origin}/api/jobs/unsubscribe?token=${encodeURIComponent(item.unsubToken)}`,
        );
        digestsSent++;
      }

      await db.savedSearch.update({
        where: { id: item.id },
        data: { lastSentAt: now },
      });
    } catch {
      // Keep processing other saved searches if one fails.
    }
  }

  return Response.json({ ok: true, checked: due.length, digestsSent });
}
