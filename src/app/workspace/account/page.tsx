import { AccountControls } from "@/components/account-controls";
import { requireOwner } from "@/lib/auth";
import { billingProvider, calculateGstBreakdown, getUserSubscription } from "@/lib/billing";
import { db } from "@/lib/db";
import { ensureReferralCode } from "@/lib/referrals";

export const metadata = { title: "Account & Billing — ApplyPilot" };

export default async function AccountSettingsPage() {
  const userId = await requireOwner();
  const [user, tokens, sub, profile, referralCode, referrals] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { email: true, name: true, timezone: true, emailVerified: true, passwordHash: true },
    }),
    db.extensionToken.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, createdAt: true, lastUsedAt: true, expiresAt: true },
    }),
    getUserSubscription(userId),
    db.profile.findUnique({ where: { userId } }),
    ensureReferralCode(userId),
    db.referral.findMany({
      where: { referrerId: userId },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: { id: true, status: true, rewardedAt: true, createdAt: true },
    }),
  ]);

  return (
    <main className="work-shell">
      <header className="work-nav">
        <a href="/workspace">← Back to workspace</a>
        <strong>Account &amp; Billing</strong>
      </header>
      <div className="work-intro">
        <h1>Account settings</h1>
        <p>Manage your timezone, password, extension API tokens, data export, and subscription.</p>
      </div>
      <AccountControls
        user={{
          email: user.email,
          name: user.name,
          timezone: user.timezone,
          emailVerified: user.emailVerified?.toISOString() ?? null,
          hasPassword: Boolean(user.passwordHash),
          plan: sub.plan,
        }}
        tokens={tokens.map((t) => ({
          id: t.id,
          name: t.name,
          createdAt: t.createdAt.toISOString(),
          lastUsedAt: t.lastUsedAt?.toISOString() ?? null,
          expiresAt: t.expiresAt?.toISOString() ?? null,
        }))}
        billingConfigured={billingProvider() !== "none"}
        gstSummary={calculateGstBreakdown()}
        profile={
          profile
            ? {
                slug: profile.slug,
                enabled: profile.enabled,
                headline: profile.headline,
                bio: profile.bio,
                visibleSections: profile.visibleSections,
                showEmail: profile.showEmail,
                showPhone: profile.showPhone,
                allowIndexing: profile.allowIndexing,
              }
            : null
        }
        referral={{
          code: referralCode,
          inviteUrl: `${(process.env.NEXTAUTH_URL || "https://applypilot.app").replace(/\/$/, "")}/signup?ref=${encodeURIComponent(referralCode)}`,
          items: referrals.map((r) => ({
            id: r.id,
            status: r.status,
            rewardedAt: r.rewardedAt?.toISOString() ?? null,
            createdAt: r.createdAt.toISOString(),
          })),
        }}
      />
    </main>
  );
}
