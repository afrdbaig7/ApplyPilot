import Link from "next/link";
import { consumeVerificationToken } from "@/lib/accounts";
import { db } from "@/lib/db";

export const metadata = { title: "Verify email — ApplyPilot" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  let verifiedEmail: string | null = null;

  if (token) {
    const identifier = await consumeVerificationToken(token, "EMAIL_VERIFY");
    if (identifier) {
      await db.user.updateMany({
        where: { email: identifier },
        data: { emailVerified: new Date() },
      });
      verifiedEmail = identifier;
    }
  }

  return (
    <main className="mx-auto max-w-md px-5 py-20">
      <section className="work-card">
        <h1>{verifiedEmail ? "Email verified" : "Verification link unavailable"}</h1>
        <p>
          {verifiedEmail
            ? `Your address (${verifiedEmail}) is verified. You can now sign in with your password.`
            : "This verification link is invalid or expired. Sign in or request a fresh verification email from Account settings."}
        </p>
        <p>
          <Link href="/login">Continue to login</Link> · <Link href="/workspace">Open workspace</Link>
        </p>
      </section>
    </main>
  );
}
