import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { auth } from "@/auth";
import { getUnreadNotificationCount } from "@/features/notifications/queries";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export async function TopNav() {
  const session = await auth();
  const unreadCount =
    session?.user?.id && session.user.id !== "demo-user"
      ? await getUnreadNotificationCount(session.user.id)
      : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="flex h-20 items-center gap-3 px-4 md:px-6">
        <MobileNav />
        <div className="hidden flex-1 items-center md:flex">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-10"
              placeholder="Search garments, trips, or recommendations"
              aria-label="Search garments, trips, or recommendations"
            />
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="outline" size="icon" aria-label="Notifications" className="relative">
            <Link href="/dashboard/notifications">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 ? (
                <Badge className="absolute -right-2 -top-2 min-w-5 justify-center px-1 py-0.5 text-[10px]">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              ) : null}
            </Link>
          </Button>
          {session?.user ? (
            <>
              <Link
                href="/dashboard/settings"
                className="hidden rounded-full border border-border/70 bg-card/80 px-4 py-2 text-sm font-medium md:inline-flex"
              >
                {session.user.name ?? session.user.email}
              </Link>
              <div className="hidden md:block">
                <SignOutButton />
              </div>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden rounded-full border border-border/70 bg-card/80 px-4 py-2 text-sm font-medium md:inline-flex"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
