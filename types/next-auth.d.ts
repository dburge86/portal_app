import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "admin" | "viewer";
      email?: string | null;
      name?: string | null;
      image?: string | null;
    };
  }

  interface User {
    role: "admin" | "viewer";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "admin" | "viewer";
  }
}

