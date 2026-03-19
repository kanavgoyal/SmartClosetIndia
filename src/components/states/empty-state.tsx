import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type EmptyStateProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  actionLabel?: string;
};

export function EmptyState({
  title,
  description,
  icon: Icon,
  actionLabel,
}: EmptyStateProps) {
  return (
    <Card className="border-dashed">
      <CardHeader className="items-center text-center">
        <div className="mb-1 flex h-16 w-16 items-center justify-center rounded-[1.3rem] bg-[radial-gradient(circle_at_top,_hsl(var(--accent)/0.24),_transparent_65%),linear-gradient(180deg,_hsl(var(--secondary)),_hsl(var(--secondary)/0.7))] text-secondary-foreground shadow-sm">
          <Icon className="h-6 w-6" />
        </div>
        <CardTitle className="text-xl md:text-2xl">{title}</CardTitle>
        <CardDescription className="max-w-md text-pretty">{description}</CardDescription>
      </CardHeader>
      {actionLabel ? (
        <CardContent className="flex justify-center pt-0">
          <Button variant="secondary" className="min-w-36">
            {actionLabel}
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}
