"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  changeAccountPassword,
  createExtensionToken,
  deleteAccountPermanently,
  resendVerification,
  revokeAllSessions,
  revokeExtensionToken,
  updateProfileSettings,
} from "@/app/workspace/account/actions";
import { savePublicProfile } from "@/app/workspace/profile/actions";
import { PROFILE_SECTIONS } from "@/lib/profiles";
import { TaskForm } from "@/components/task-form";

type PublicProfileProps = {
  slug: string;
  enabled: boolean;
  headline: string;
  bio: string;
  visibleSections: string[];
  showEmail: boolean;
  showPhone: boolean;
  allowIndexing: boolean;
};

type ReferralSummary = {
  code: string;
  inviteUrl: string;
  items: { id: string; status: string; rewardedAt: string | null; createdAt: string }[];
};

type Props = {
  user: {
    email: string;
    name: string | null;
    timezone: string;
    emailVerified: string | null;
    hasPassword: boolean;
    plan: "FREE" | "PRO";
  };
  tokens: { id: string; name: string; createdAt: string; lastUsedAt: string | null; expiresAt?: string | null }[];
  billingConfigured: boolean;
  gstSummary: { totalInr: number; baseInr: number; gstInr: number };
  profile?: PublicProfileProps | null;
  referral?: ReferralSummary;
};

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Singapore",
];

export function AccountControls({ user, tokens, billingConfigured, gstSummary, profile, referral }: Props) {
  const [newToken, setNewToken] = useState("");
  const [tokenName, setTokenName] = useState("");
  const [tokenMsg, setTokenMsg] = useState("");
  const [billingMsg, setBillingMsg] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteMsg, setDeleteMsg] = useState("");

  async function handleCreateToken(e: React.FormEvent) {
    e.preventDefault();
    setTokenMsg("");
    setNewToken("");
    const res = await createExtensionToken(tokenName);
    if (res.error) setTokenMsg(res.error);
    else if (res.token) {
      setNewToken(res.token);
      setTokenName("");
    }
  }

  async function handleCheckout() {
    setBillingMsg("Preparing checkout…");
    try {
      const res = await fetch("/api/billing/checkout", { method: "POST" });
      const data = await res.json();
      if (data.url) window.location.assign(data.url);
      else setBillingMsg(data.error || "Billing is not enabled on this deployment.");
    } catch {
      setBillingMsg("Unable to start checkout right now.");
    }
  }

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    const form = new FormData();
    form.set("confirm", deleteConfirm);
    const result = await deleteAccountPermanently(form);
    if (result === "DELETED") {
      await signOut({ callbackUrl: "/" });
    } else {
      setDeleteMsg(result);
    }
  }

  return (
    <div className="work-grid">
      <div>
        <section className="work-card">
          <h2>Profile &amp; timezone</h2>
          <p>
            Email: <strong>{user.email}</strong> (
            {user.emailVerified ? "Verified" : "Unverified"})
          </p>
          {!user.emailVerified && (
            <TaskForm action={resendVerification} submit="Send verification email">
              <span />
            </TaskForm>
          )}
          <TaskForm action={updateProfileSettings} submit="Save profile">
            <label>
              Display name
              <input name="name" defaultValue={user.name ?? ""} maxLength={100} />
            </label>
            <label>
              Activity streak timezone
              <input name="timezone" list="tz-list" defaultValue={user.timezone} required maxLength={64} />
              <datalist id="tz-list">
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz} />
                ))}
              </datalist>
            </label>
          </TaskForm>
        </section>

        <section className="work-card">
          <h2>Security &amp; sessions</h2>
          <TaskForm action={changeAccountPassword} submit="Update password">
            {user.hasPassword && (
              <label>
                Current password
                <input type="password" name="currentPassword" required autoComplete="current-password" />
              </label>
            )}
            <label>
              New password (12+ chars)
              <input type="password" name="newPassword" required minLength={12} maxLength={128} autoComplete="new-password" />
            </label>
          </TaskForm>
          <TaskForm action={revokeAllSessions} submit="Sign out all devices">
            <span />
          </TaskForm>
        </section>

        <section className="work-card">
          <h2>Extension API tokens</h2>
          <p>Optional bearer tokens let the Chrome extension sync without relying only on browser cookies.</p>
          <form onSubmit={handleCreateToken}>
            <label>
              Token label
              <input
                value={tokenName}
                onChange={(e) => setTokenName(e.target.value)}
                placeholder="Chrome desktop"
                maxLength={60}
              />
            </label>
            <button type="submit">Generate token</button>
          </form>
          {tokenMsg && <p role="alert">{tokenMsg}</p>}
          {newToken && (
            <div className="entry">
              <p>Copy this token now (shown once):</p>
              <code>{newToken}</code>
            </div>
          )}
          {tokens.map((t) => (
            <div key={t.id} className="entry">
              <p>
                <strong>{t.name}</strong> · Created {t.createdAt.slice(0, 10)}
                {t.lastUsedAt ? ` · Last used ${t.lastUsedAt.slice(0, 10)}` : " · Never used"}
                {t.expiresAt ? ` · Expires ${t.expiresAt.slice(0, 10)}` : ""}
              </p>
              <TaskForm action={revokeExtensionToken} submit="Revoke">
                <input type="hidden" name="id" value={t.id} />
              </TaskForm>
            </div>
          ))}
        </section>
      </div>

      <div>
        <section className="work-card">
          <h2>Plan &amp; billing</h2>
          <p>
            Current plan: <strong>{user.plan}</strong>
          </p>
          <p>
            Pro monthly: ₹{gstSummary.totalInr} (₹{gstSummary.baseInr} base + ₹{gstSummary.gstInr} 18% GST)
          </p>
          {user.plan === "FREE" && (
            <button type="button" onClick={handleCheckout} disabled={!billingConfigured}>
              {billingConfigured ? "Upgrade to Pro" : "Billing provider unconfigured"}
            </button>
          )}
          {billingMsg && <p role="status">{billingMsg}</p>}
        </section>

        <section className="work-card">
          <h2>Public profile (opt-in)</h2>
          <p>Disabled by default. Email and phone remain hidden unless you explicitly tick them below.</p>
          <TaskForm action={savePublicProfile} submit="Save public profile">
            <label className="inline-check">
              <input type="checkbox" name="enabled" defaultChecked={profile?.enabled ?? false} />
              Publish my profile at /p/slug
            </label>
            <label>
              Profile handle (slug)
              <input
                name="slug"
                required
                minLength={3}
                maxLength={40}
                defaultValue={profile?.slug ?? ""}
                placeholder="asha-nair"
              />
            </label>
            <label>
              Headline
              <input name="headline" maxLength={160} defaultValue={profile?.headline ?? ""} placeholder="Backend Engineer · TypeScript & SQL" />
            </label>
            <label>
              Short bio
              <textarea name="bio" rows={3} maxLength={1000} defaultValue={profile?.bio ?? ""} />
            </label>
            <fieldset style={{ border: "none", padding: 0, margin: "6px 0" }}>
              <legend style={{ fontWeight: 600, fontSize: "0.9em" }}>Visible sections from latest resume</legend>
              {PROFILE_SECTIONS.map((sec) => (
                <label className="inline-check" key={sec}>
                  <input
                    type="checkbox"
                    name="visibleSections"
                    value={sec}
                    defaultChecked={profile ? profile.visibleSections.includes(sec) : true}
                  />
                  {sec}
                </label>
              ))}
            </fieldset>
            <label className="inline-check">
              <input type="checkbox" name="showEmail" defaultChecked={profile?.showEmail ?? false} />
              Show my email address on public profile
            </label>
            <label className="inline-check">
              <input type="checkbox" name="showPhone" defaultChecked={profile?.showPhone ?? false} />
              Show phone number on public profile
            </label>
            <label className="inline-check">
              <input type="checkbox" name="allowIndexing" defaultChecked={profile?.allowIndexing ?? false} />
              Allow search engines to index this page (noindex when unchecked)
            </label>
          </TaskForm>
          {profile?.enabled && (
            <p>
              Live URL: <a href={`/p/${encodeURIComponent(profile.slug)}`}>/p/{profile.slug}</a>
            </p>
          )}
        </section>

        {referral && (
          <section className="work-card">
            <h2>Referrals &amp; rewards</h2>
            <p>
              Share your invite link. You receive +14 days of Pro (up to 5 rewards/month) after a referred friend
              verifies their email and exports a resume or saves an application.
            </p>
            <label>
              Invite URL
              <input readOnly value={referral.inviteUrl} />
            </label>
            {referral.items.length === 0 ? (
              <p>No referral invites recorded yet.</p>
            ) : (
              referral.items.map((item) => (
                <p key={item.id} className="entry">
                  Invite {item.createdAt.slice(0, 10)} · <strong>{item.status}</strong>
                  {item.rewardedAt ? ` (rewarded ${item.rewardedAt.slice(0, 10)})` : ""}
                </p>
              ))
            )}
          </section>
        )}

        <section className="work-card">
          <h2>Export &amp; delete account</h2>
          <p>Download all your profile details, resumes, applications, and achievements as JSON.</p>
          <p>
            <a href="/api/account/export" download>
              Download my data (JSON)
            </a>
          </p>
          <form onSubmit={handleDelete}>
            <label>
              Type DELETE to permanently erase your account and all data
              <input
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="DELETE"
                required
              />
            </label>
            <button type="submit">Delete account permanently</button>
          </form>
          {deleteMsg && <p role="alert">{deleteMsg}</p>}
        </section>
      </div>
    </div>
  );
}
