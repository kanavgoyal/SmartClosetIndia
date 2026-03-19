import type { Metadata } from "next";
import { IBM_Plex_Sans, Manrope } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/app/providers";
import { auth } from "@/auth";
import { productName, productTagline } from "@/lib/constants";
import { mapThemePreferenceToNextTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const headingFont = Manrope({
  subsets: ["latin"],
  variable: "--font-heading",
});

const bodyFont = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: productName,
  description: productTagline,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  const themePreference = mapThemePreferenceToNextTheme(session?.user?.themePreference);

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          headingFont.variable,
          bodyFont.variable,
          "font-[family-name:var(--font-body)] text-foreground",
        )}
      >
        <AppProviders defaultTheme={themePreference}>{children}</AppProviders>
      </body>
    </html>
  );
}
