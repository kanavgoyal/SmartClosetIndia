"use client";

import { Monitor, Moon, SunMedium } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { setTheme, theme } = useTheme();

  const themes = [
    { value: "light", icon: SunMedium, label: "Light" },
    { value: "dark", icon: Moon, label: "Dark" },
    { value: "system", icon: Monitor, label: "System" },
  ] as const;

  return (
    <div
      className="flex items-center gap-1 rounded-full border border-border/70 bg-card/80 p-1"
      role="group"
      aria-label="Theme switch"
    >
      {themes.map(({ value, icon: Icon, label }) => (
        <Button
          key={value}
          variant={theme === value ? "default" : "ghost"}
          size="icon"
          className="h-8 w-8"
          onClick={() => setTheme(value)}
          aria-label={`Switch to ${label} theme`}
          aria-pressed={theme === value}
        >
          <Icon className="h-4 w-4" />
        </Button>
      ))}
    </div>
  );
}
