import { getServerSession, type NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { redirect } from "next/navigation";
import { db } from "./db";
import { allowAttempt, emailInput, matchesPassword, passwordInput } from "./accounts";

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const authOptions: NextAuthOptions = {
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt", maxAge: 7 * 86400 },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(input) {
        const email = emailInput.safeParse(input?.email);
        const password = passwordInput.safeParse(input?.password);
        if (!email.success || !password.success || !await allowAttempt("login:" + email.data, 12)) return null;
        const user = await db.user.findUnique({ where: { email: email.data } });
        if (!await matchesPassword(password.data, user?.passwordHash) || !user) return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
    ...(googleEnabled ? [Google({ clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! })] : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      const email = emailInput.safeParse(user.email);
      if (!email.success || !(profile as { email_verified?: boolean })?.email_verified) return false;
      const googleId = account.providerAccountId;
      const existing = await db.user.findUnique({ where: { googleId } });
      if (existing) return true;
      // Never merge an existing password account solely on the basis of its email.
      const result = await db.user.createMany({ data: [{ email: email.data, googleId, name: user.name }], skipDuplicates: true });
      return result.count === 1 || Boolean(await db.user.findUnique({ where: { googleId } }));
    },
    async jwt({ token, user, account }) {
      if (account?.provider === "google") {
        const owner = await db.user.findUniqueOrThrow({ where: { googleId: account.providerAccountId }, select: { id: true } });
        token.sub = owner.id;
      } else if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) Object.assign(session.user, { id: token.sub });
      return session;
    },
  },
};
export async function requireOwner() {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) redirect("/login?next=workspace");
  return id;
}
