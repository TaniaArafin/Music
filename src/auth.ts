import NextAuth from "next-auth";
import { connection } from "next/server";
import type { Provider } from "next-auth/providers";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { authProviders } from "@/lib/env";

export const DEMO_USER = {
  email: "demo@music.io",
  name: "Demo Listener",
};

const providers: Provider[] = [
  // One-click demo account so recruiters can try the app without signing up.
  Credentials({
    id: "demo",
    name: "Demo account",
    credentials: {},
    async authorize() {
      const user = await db.user.upsert({
        where: { email: DEMO_USER.email },
        update: {},
        create: DEMO_USER,
      });
      return { id: user.id, name: user.name, email: user.email, image: user.image };
    },
  }),
];

if (authProviders.github) providers.push(GitHub);
if (authProviders.google) providers.push(Google);

const nextAuth = NextAuth({
  adapter: PrismaAdapter(db),
  // The demo login uses the Credentials provider, which needs JWT sessions.
  session: { strategy: "jwt" },
  providers,
  pages: { signIn: "/login" },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

export const { handlers, signIn, signOut } = nextAuth;

/**
 * Returns the current session. Waits for the real request first: Auth.js creates a random
 * CSRF token, and Next.js doesn't allow random values while prerendering.
 * Call it inside <Suspense> when rendering.
 */
export async function auth() {
  await connection();
  return nextAuth.auth();
}
