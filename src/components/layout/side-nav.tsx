"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { dashboardNavItems } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-72 shrink-0 border-r border-border/60 bg-card/60 px-5 py-6 backdrop-blur md:flex md:flex-col">
      <div className="mb-8 space-y-2 px-3">
        <p className="text-xs font-medium uppercase tracking-[0.28em] text-muted-foreground">
          Command center
        </p>
        <h2 className="text-lg font-semibold tracking-tight">Personal Asset Graph</h2>
      </div>

      <nav className="space-y-1">
        {dashboardNavItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-2xl px-3 py-3 text-sm transition",
                isActive
                  ? "bg-primary text-primary-foreground shadow-soft"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-3">
                <item.icon className="h-4 w-4" />
                {item.title}
              </span>
              {item.badge ? (
                <Badge
                  variant={isActive ? "secondary" : "outline"}
                  className={cn(isActive && "bg-white/20 text-white")}
                >
                  {item.badge}
                </Badge>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-3">
        <Separator className="mb-5" />
        <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
          <p className="text-sm font-medium">Foundation status</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Dashboard shell, theming, auth, query state, and system feedback primitives are ready.
          </p>
        </div>
      </div>
    </aside>
  );
}
