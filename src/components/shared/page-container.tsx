import type { PropsWithChildren } from "react";
import { cn } from "@/lib/utils";

type PageContainerProps = PropsWithChildren<{
  className?: string;
}>;

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div className={cn("container px-4 py-6 md:px-6 md:py-8 xl:py-10", className)}>
      {children}
    </div>
  );
}
