"use client";

import { Sparkles } from "lucide-react";
import type { ClothingTagSuggestion } from "@/features/wardrobe/tagging";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type ClothingTagSuggestionsProps = {
  suggestion: ClothingTagSuggestion;
  isLoading?: boolean;
  error?: string | null;
  onApply: (suggestion: ClothingTagSuggestion) => void;
  onDismiss: () => void;
};

export function ClothingTagSuggestions({
  suggestion,
  isLoading,
  error,
  onApply,
  onDismiss,
}: ClothingTagSuggestionsProps) {
  const entries = [
    suggestion.category ? { label: "Category", value: suggestion.category.replaceAll("_", " ") } : null,
    suggestion.color ? { label: "Color", value: suggestion.color } : null,
    suggestion.pattern ? { label: "Pattern", value: suggestion.pattern } : null,
    suggestion.season ? { label: "Season", value: suggestion.season } : null,
    suggestion.occasion ? { label: "Occasion", value: suggestion.occasion } : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-primary/10 p-2 text-primary">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-lg">Suggested tags</CardTitle>
            <CardDescription>
              Metadata-based MVP suggestion. Review and confirm before saving.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">Provider: {suggestion.provider}</Badge>
          <Badge variant="outline">Confidence: {suggestion.confidence}</Badge>
          {isLoading ? <Badge>Refreshing</Badge> : null}
        </div>
        <p className="text-sm text-muted-foreground">{suggestion.summary}</p>
        {entries.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {entries.map((entry) => (
              <div key={entry.label} className="rounded-2xl border border-border/70 bg-background/80 px-4 py-3">
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{entry.label}</p>
                <p className="mt-2 font-medium">{entry.value}</p>
              </div>
            ))}
          </div>
        ) : null}
        {error ? (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => onApply(suggestion)}>
            Apply suggestions
          </Button>
          <Button type="button" variant="ghost" onClick={onDismiss}>
            Dismiss
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
