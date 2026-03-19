import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: "ADMIN" | "USER";
      onboardingCompleted: boolean;
      city?: string | null;
      themePreference?: "SYSTEM" | "LIGHT" | "DARK";
      isProfilePrivate?: boolean;
      aiImageAnalysisConsent?: boolean;
    };
  }

  interface User {
    role?: "ADMIN" | "USER";
    onboardingCompleted?: boolean;
    city?: string | null;
    themePreference?: "SYSTEM" | "LIGHT" | "DARK";
    isProfilePrivate?: boolean;
    aiImageAnalysisConsent?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "ADMIN" | "USER";
    onboardingCompleted?: boolean;
    city?: string | null;
    themePreference?: "SYSTEM" | "LIGHT" | "DARK";
    isProfilePrivate?: boolean;
    aiImageAnalysisConsent?: boolean;
  }
}
