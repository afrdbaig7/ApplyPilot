import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — ApplyPilot",
  description: "How ApplyPilot collects, processes, protects, exports, and deletes your personal data.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16 space-y-6">
      <nav>
        <Link href="/" className="text-sm underline">
          ← Back to ApplyPilot
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">Effective date: December 6, 2026</p>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. Data we collect</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          When you create an account, we store your email address, optional display name, timezone preference,
          model-consent timestamp, optional extension form-fill defaults, saved resume text, reusable Q&amp;A
          answers bank, saved job search alerts, optional public profile preferences, referral invite ledger, tracked
          job postings, cover letters, verified achievement notes, and application stage history.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. How we use your data (DPDP Act &amp; GDPR notice)</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Your personal data is used solely to provide your private workspace, generate document exports, check
          writing readiness, and sync details you choose to use in the browser extension. Public profiles remain
          disabled (and marked <code>noindex</code>) unless you explicitly publish them, and email/phone remain
          hidden unless you opt in. External AI model generation sends only the resume text and posting text you
          submit after explicit recorded consent to the configured model provider (or directly from your browser when
          using Bring-Your-Own-Key in extension options). Extension telemetry logs anonymous action counts only and
          never stores form values or page content.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Your rights: export, correction, and deletion</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          You can edit or delete individual resumes and applications in your workspace, download a complete JSON
          copy of your data, or permanently delete your account and all cascading records anytime from{" "}
          <Link href="/workspace/account" className="underline">
            Account settings
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">4. Grievance &amp; privacy contact</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          To contact our Privacy / Grievance Officer, write to{" "}
          <a href="mailto:hello@applypilot.app" className="underline">
            hello@applypilot.app
          </a>{" "}
          or submit a request via{" "}
          <Link href="/contact" className="underline">
            our contact page
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
