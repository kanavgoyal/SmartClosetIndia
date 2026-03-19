import Link from "next/link";
import { SearchX } from "lucide-react";
import { PageContainer } from "@/components/shared/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <PageContainer className="flex min-h-screen items-center justify-center">
      <Card className="max-w-lg">
        <CardHeader className="items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <SearchX className="h-6 w-6" />
          </div>
          <CardTitle>Page not found</CardTitle>
          <CardDescription>
            The route you requested does not exist in the current Smart Closet AI foundation.
          </CardDescription>
          <Button asChild className="mt-3">
            <Link href="/">Return home</Link>
          </Button>
        </CardHeader>
      </Card>
    </PageContainer>
  );
}
