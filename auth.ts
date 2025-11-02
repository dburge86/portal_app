/**
 * Auth.js (NextAuth v5) configuration with Prisma adapter.
 * Strategy: JWT. Role assignment based on ADMIN_EMAILS env.
 */

import NextAuth, { type DefaultSession } from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { adminEmails } from "@/lib/featureFlags";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      role: "admin" | "viewer";
      name?: string | null;
    } & DefaultSession["user"];
  }
  interface User {
    role: "admin" | "viewer";
  }
}

async function ensureRole(email: string) {
  const admins = adminEmails();
  const isAdmin = admins.includes(email.toLowerCase());
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.role !== (isAdmin ? "admin" : "viewer")) {
    await prisma.user.update({ where: { id: user.id }, data: { role: isAdmin ? "admin" : "viewer" } });
  }
  return isAdmin ? "admin" : "viewer";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID ?? "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? ""
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? ""
    })
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user?.email) {
        // On first sign in, ensure role in DB based on ADMIN_EMAILS
        token.role = await ensureRole(user.email);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = (token as any).role ?? "viewer";
        (session.user as any).id = (token as any).sub;
      }
      return session;
    }
  },
  // Basic pages are provided by Auth.js at /api/auth/*
});

