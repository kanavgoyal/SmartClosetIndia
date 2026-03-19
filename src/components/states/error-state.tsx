"use client";

import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ErrorStateProps = {
  title?: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = "Something went wrong",
  description = "An unexpected issue interrupted this experience. Try again or return to a stable path.",
  retryLabel = "Try again",
  onRetry,
}: ErrorStateProps) {
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader className="items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <CardTitle>{title}</CardTitle>
        <CardDescription className="max-w-md">{description}</CardDescription>
        {onRetry ? (
          <div className="pt-2">
            <Button onClick={onRetry}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              {retryLabel}
            </Button>
          </div>
        ) : null}
      </CardHeader>
    </Card>
  );
}
