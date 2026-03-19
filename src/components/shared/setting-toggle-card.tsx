"use client";

import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

type SettingToggleCardProps = {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  icon: ComponentType<{ className?: string }>;
};

export function SettingToggleCard({
  title,
  description,
  checked,
  onChange,
  disabled = false,
  icon: Icon,
}: SettingToggleCardProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 rounded-full transition",
          checked ? "bg-primary" : "bg-muted",
          disabled && "cursor-not-allowed opacity-70",
        )}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-white transition",
            checked ? "left-6" : "left-1",
          )}
        />
      </button>
    </div>
  );
}
