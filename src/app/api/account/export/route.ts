import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      emailVerified: true,
      name: true,
      timezone: true,
      plan: true,
      modelConsentAt: true,
      extensionProfile: true,
      referralCode: true,
      createdAt: true,
      resumes: {
        select: {
          id: true,
          title: true,
          body: true,
          structured: true,
          template: true,
          sourceVersionId: true,
          tailoredForId: true,
          createdAt: true,
        },
      },
      applications: {
        include: { history: true },
      },
      achievements: { select: { id: true, statement: true } },
      activity: { select: { day: true } },
      savedSearches: {
        select: {
          id: true,
          query: true,
          country: true,
          remote: true,
          fresher: true,
          frequency: true,
          lastSentAt: true,
          createdAt: true,
        },
      },
      answerBank: {
        select: {
          id: true,
          question: true,
          answer: true,
          tags: true,
          updatedAt: true,
        },
      },
      profile: {
        select: {
          slug: true,
          enabled: true,
          headline: true,
          bio: true,
          visibleSections: true,
          showEmail: true,
          showPhone: true,
          allowIndexing: true,
          updatedAt: true,
        },
      },
      referralsSent: {
        select: {
          id: true,
          code: true,
          status: true,
          rewardedAt: true,
          createdAt: true,
        },
      },
    },
  });

  return new Response(JSON.stringify(user, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="applypilot-data-export.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
