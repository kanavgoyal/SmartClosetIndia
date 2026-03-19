import * as React from "react";
import { cn } from "@/lib/utils";

export const nativeSelectClassName =
  "flex h-11 w-full rounded-2xl border border-input bg-background/80 px-4 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring";

export type NativeSelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, ...props }, ref) => {
    return <select ref={ref} className={cn(nativeSelectClassName, className)} {...props} />;
  },
);

NativeSelect.displayName = "NativeSelect";
