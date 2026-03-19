"use client";

import { ErrorState } from "@/components/states/error-state";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container flex min-h-screen items-center justify-center px-4 py-10">
      <ErrorState onRetry={reset} />
    </div>
  );
}
