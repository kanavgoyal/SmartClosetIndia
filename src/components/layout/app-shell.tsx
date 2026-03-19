import type { PropsWithChildren } from "react";
import { AppLogo } from "@/components/shared/app-logo";
import { SideNav } from "@/components/layout/side-nav";
import { TopNav } from "@/components/layout/top-nav";

export function AppShell({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen">
      <div className="border-b border-border/60 bg-background/70 px-4 py-4 backdrop-blur md:px-6">
        <AppLogo />
      </div>
      <div className="flex min-h-[calc(100vh-81px)]">
        <SideNav />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopNav />
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
