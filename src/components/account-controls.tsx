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
import { TaskForm } from "@/components/task-form";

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

export function AccountControls({ user, tokens, billingConfigured, gstSummary }: Props) {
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
