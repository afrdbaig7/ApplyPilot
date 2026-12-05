import Link from "next/link";

export const metadata = {
  title: "Terms of Service — ApplyPilot",
  description: "Terms governing the use of ApplyPilot workspace, document tools, and browser extension.",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-16 space-y-6">
      <nav>
        <Link href="/" className="text-sm underline">
          ← Back to ApplyPilot
        </Link>
      </nav>
      <h1 className="text-3xl font-semibold tracking-tight">Terms of Service</h1>
      <p className="text-sm text-muted-foreground">Effective date: December 6, 2026</p>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">1. User responsibility &amp; human review</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          ApplyPilot helps organize resumes, compare job requirements, and pre-fill application forms. You are
          solely responsible for reviewing every resume, cover letter, and form field for truthfulness and accuracy
          before submitting any job application to an employer.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">2. Acceptable use</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          You agree not to abuse rate limits, share unauthorized automated scrapers, or use ApplyPilot to violate
          third-party employer portal terms. Extension autofill is strictly user-initiated.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">3. Subscriptions, GST &amp; refunds</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Paid Pro plans are billed monthly (inclusive of applicable 18% GST in India). You may cancel anytime
          before the next billing period. Refunds for duplicate or accidental charges within 7 days can be
          requested via{" "}
          <Link href="/contact" className="underline">
            Support
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
