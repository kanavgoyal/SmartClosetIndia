import { compare } from "bcryptjs";
import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { userAuthSelect, userSessionSelect } from "@/features/user/selects";
import { emailSchema } from "@/lib/validation";

const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(8),
});

export const authConfig = {
  secret: env.AUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = signInSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        if (email === env.DEMO_USER_EMAIL && password === env.DEMO_USER_PASSWORD) {
          return {
            id: "demo-user",
            email,
            name: "Demo User",
            role: "ADMIN",
            onboardingCompleted: true,
            city: "Bengaluru",
            themePreference: "SYSTEM",
            isProfilePrivate: false,
            aiImageAnalysisConsent: true,
          };
        }

        const user = await db.user.findUnique({
          where: { email },
          select: userAuthSelect,
        });

        if (!user?.hashedPassword) {
          return null;
        }

        const isPasswordValid = await compare(password, user.hashedPassword);

        if (!isPasswordValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
          onboardingCompleted: user.onboardingCompleted,
          city: user.preferences?.city ?? null,
          themePreference: user.preferences?.themePreference ?? "SYSTEM",
          isProfilePrivate: user.preferences?.isProfilePrivate ?? false,
          aiImageAnalysisConsent: user.preferences?.aiImageAnalysisConsent ?? false,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role ?? "USER";
        token.onboardingCompleted = user.onboardingCompleted ?? false;
        token.city = user.city ?? null;
        token.themePreference = user.themePreference ?? "SYSTEM";
        token.isProfilePrivate = user.isProfilePrivate ?? false;
        token.aiImageAnalysisConsent = user.aiImageAnalysisConsent ?? false;
      }

      if (!user && token.sub && token.sub !== "demo-user") {
        const currentUser = await db.user.findUnique({
          where: { id: token.sub },
          select: userSessionSelect,
        });

        if (currentUser) {
          token.name = currentUser.name;
          token.email = currentUser.email;
          token.role = currentUser.role;
          token.city = currentUser.preferences?.city ?? null;
          token.onboardingCompleted = currentUser.onboardingCompleted;
          token.themePreference = currentUser.preferences?.themePreference ?? "SYSTEM";
          token.isProfilePrivate = currentUser.preferences?.isProfilePrivate ?? false;
          token.aiImageAnalysisConsent =
            currentUser.preferences?.aiImageAnalysisConsent ?? false;
        }
      }

      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? session.user.id;
        session.user.role = (token.role as "ADMIN" | "USER" | undefined) ?? "USER";
        session.user.onboardingCompleted = Boolean(token.onboardingCompleted);
        session.user.city = (token.city as string | null | undefined) ?? null;
        session.user.themePreference =
          (token.themePreference as "SYSTEM" | "LIGHT" | "DARK" | undefined) ?? "SYSTEM";
        session.user.isProfilePrivate = Boolean(token.isProfilePrivate);
        session.user.aiImageAnalysisConsent = Boolean(token.aiImageAnalysisConsent);
      }

      return session;
    },
  },
} satisfies NextAuthConfig;
