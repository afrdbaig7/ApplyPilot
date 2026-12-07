import { timingSafeEqual } from "node:crypto";
import { cleanupExpiredAuthRecords } from "@/lib/accounts";
import { cleanupOldBillingEvents, expireStaleSubscriptions } from "@/lib/billing";
import { db } from "@/lib/db";
import { sendFollowUpReminderEmail } from "@/lib/email";
import { ingestJobs } from "@/lib/jobs";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

  if (!secret || token.length !== secret.length || !timingSafeEqual(Buffer.from(token), Buffer.from(secret))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [cleanup, expiredSubscriptions, prunedBillingEvents] = await Promise.all([
    cleanupExpiredAuthRecords(),
    expireStaleSubscriptions(),
    cleanupOldBillingEvents(),
  ]);

  const todayUtc = new Date().toISOString().slice(0, 10);
  const dueReminders = await db.application.findMany({
    where: { followUp: todayUtc, archived: false },
    include: { user: { select: { email: true } } },
    take: 100,
  });

  let remindersSent = 0;
  for (const app of dueReminders) {
    try {
      await sendFollowUpReminderEmail(app.user.email, app.company, app.title, todayUtc);
      remindersSent++;
    } catch {
      // Continue sending remaining reminders.
    }
  }

  const syncJobs = new URL(request.url).searchParams.get("jobs") === "1";
  const jobResult = syncJobs ? await ingestJobs() : { upserted: 0 };

  return Response.json({
    ok: true,
    cleanup,
    expiredSubscriptions,
    prunedBillingEvents,
    remindersSent,
    ...jobResult,
  });
}
