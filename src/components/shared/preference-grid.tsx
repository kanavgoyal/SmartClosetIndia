"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type PreferenceGridProps = {
  value: string[];
  onChange: (nextValue: string[]) => void;
  options: readonly string[];
  disabled?: boolean;
  dense?: boolean;
};

export function PreferenceGrid({
  value,
  onChange,
  options,
  disabled = false,
  dense = false,
}: PreferenceGridProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {options.map((option) => {
        const active = value.includes(option);

        return (
          <button
            key={option}
            type="button"
            disabled={disabled}
            onClick={() =>
              onChange(active ? value.filter((item) => item !== option) : [...value, option])
            }
            className={cn(
              "flex items-center justify-between rounded-[1.25rem] border px-4 py-3 text-left text-sm transition",
              dense ? "min-h-14" : "min-h-16",
              active
                ? "border-primary bg-primary/10 text-foreground shadow-soft"
                : "border-border/70 bg-background/70 text-muted-foreground",
              !disabled && "hover:border-primary/40 hover:bg-secondary/60 hover:text-foreground",
              disabled && "cursor-not-allowed opacity-70",
            )}
          >
            <span>{option}</span>
            {active ? <Check className="h-4 w-4 text-primary" /> : null}
          </button>
        );
      })}
    </div>
  );
}
