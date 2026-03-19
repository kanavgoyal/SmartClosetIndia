"use client";

import type { PropsWithChildren } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { makeQueryClient } from "@/lib/query/query-client";

type AppProvidersProps = PropsWithChildren<{
  defaultTheme?: "system" | "light" | "dark";
}>;

export function AppProviders({ children, defaultTheme = "system" }: AppProvidersProps) {
  const [queryClient] = useState(makeQueryClient);
  const isDevelopment = process.env.NODE_ENV === "development";

  return (
    <SessionProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme={defaultTheme}
        enableSystem
        disableTransitionOnChange
      >
        <QueryClientProvider client={queryClient}>
          {children}
          <Toaster />
          {isDevelopment ? (
            <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
          ) : null}
        </QueryClientProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
