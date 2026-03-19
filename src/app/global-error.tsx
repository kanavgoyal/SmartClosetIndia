"use client";

import { ErrorState } from "@/components/states/error-state";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-background">
        <div className="container flex min-h-screen items-center justify-center px-4 py-10">
          <ErrorState
            title="Application crashed"
            description="A root-level error interrupted Smart Closet AI. Reset the session and try again."
            onRetry={reset}
          />
        </div>
      </body>
    </html>
  );
}
