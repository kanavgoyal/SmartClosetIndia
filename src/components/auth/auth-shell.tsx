import type { PropsWithChildren } from "react";
import { Sparkles } from "lucide-react";
import { AppLogo } from "@/components/shared/app-logo";

type AuthShellProps = PropsWithChildren<{
  eyebrow: string;
  title: string;
  description: string;
}>;

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen">
      <div className="container px-4 py-6 md:px-6">
        <AppLogo />
      </div>
      <div className="container grid gap-8 px-4 pb-10 pt-4 md:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="rounded-[2rem] border border-border/70 bg-card/65 p-8 shadow-soft backdrop-blur-lg">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-4 py-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            {eyebrow}
          </div>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight md:text-5xl">{title}</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground md:text-lg">
            {description}
          </p>
          <div className="mt-10 grid gap-4">
            <div className="rounded-[1.5rem] border border-border/70 bg-background/70 p-5">
              <p className="text-sm font-medium">What this flow sets up</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Persistent auth, protected routes, and a user profile that is ready for wardrobe
                and packing recommendations.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-border/70 bg-background/70 p-5">
              <p className="text-sm font-medium">Why onboarding matters</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Style, goals, fit, and usage context become the baseline for every suggestion the
                platform makes next.
              </p>
            </div>
          </div>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
}
