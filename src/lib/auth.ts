import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { db } from "./db";
import {
  allowAttempt,
  emailInput,
  extractClientIp,
  hashToken,
  matchesPassword,
  passwordInput,
  resetAttempts,
} from "./accounts";

export function isEmailVerificationRequired(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "production" || env.REQUIRE_EMAIL_VERIFICATION === "true";
}

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const authOptions: NextAuthOptions = {
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt", maxAge: 7 * 86400 },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(input, req) {
        const email = emailInput.safeParse(input?.email);
        const password = passwordInput.safeParse(input?.password);
        if (!email.success || !password.success) return null;

        const ip = extractClientIp((name) => {
          const headers = req?.headers as Record<string, string | string[] | undefined> | undefined;
          const val = headers?.[name] ?? headers?.[name.toLowerCase()];
          return Array.isArray(val) ? val[0] : val;
        });
        const throttleKey = `login:${ip}:${email.data}`;
        if (!(await allowAttempt(throttleKey, 12))) return null;

        const user = await db.user.findUnique({ where: { email: email.data } });
        if (!user || !(await matchesPassword(password.data, user.passwordHash))) return null;

        if (isEmailVerificationRequired() && !user.emailVerified) return null;

        await resetAttempts(throttleKey);
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          tokenVersion: user.tokenVersion,
        } as { id: string; email: string; name: string | null; tokenVersion: number };
      },
    }),
    ...(googleEnabled
      ? [Google({ clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! })]
      : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      const email = emailInput.safeParse(user.email);
      if (!email.success || !(profile as { email_verified?: boolean })?.email_verified) return false;
      const googleId = account.providerAccountId;
      const existingByGoogle = await db.user.findUnique({ where: { googleId } });
      if (existingByGoogle) return true;

      const existingByEmail = await db.user.findUnique({ where: { email: email.data } });
      if (existingByEmail) {
        // Never allow an unverified password squat to lock out the real verified Google account owner.
        if (!existingByEmail.emailVerified && !existingByEmail.googleId) {
          await db.user.update({
            where: { id: existingByEmail.id },
            data: {
              googleId,
              emailVerified: new Date(),
              passwordHash: null,
              name: existingByEmail.name || user.name,
              tokenVersion: { increment: 1 },
            },
          });
          return true;
        }
        // Never merge an already-verified password account solely by email.
        return false;
      }

      await db.user.create({
        data: {
          email: email.data,
          googleId,
          emailVerified: new Date(),
          name: user.name,
        },
      });
      return true;
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google") {
        const owner = await db.user.findUniqueOrThrow({
          where: { googleId: account.providerAccountId },
          select: { id: true, tokenVersion: true },
        });
        token.sub = owner.id;
        token.tokenVersion = owner.tokenVersion;
      } else if (user) {
        token.sub = user.id;
        token.tokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        const user = await db.user.findUnique({
          where: { id: token.sub },
          select: { id: true, tokenVersion: true },
        });
        if (!user || user.tokenVersion !== (token.tokenVersion ?? 0)) {
          return { ...session, user: undefined };
        }
        Object.assign(session.user, { id: user.id });
      }
      return session;
    },
  },
};

export async function getSessionUserId() {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  const exists = await db.user.findUnique({ where: { id }, select: { id: true } });
  return exists ? exists.id : null;
}

export async function requireOwner() {
  const id = await getSessionUserId();
  if (!id) redirect("/login?next=workspace");
  return id;
}

export async function authenticateExtensionRequest(request: Request): Promise<string | null> {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const raw = authHeader.slice(7).trim();
    if (raw) {
      const tokenHash = hashToken(raw);
      const tokenRow = await db.extensionToken.findUnique({ where: { tokenHash } });
      const now = new Date();
      if (tokenRow && !tokenRow.revokedAt && (!tokenRow.expiresAt || tokenRow.expiresAt > now)) {
        await db.extensionToken.update({
          where: { id: tokenRow.id },
          data: { lastUsedAt: now },
        });
        return tokenRow.userId;
      }
      return null;
    }
  }
  return getSessionUserId();
}
