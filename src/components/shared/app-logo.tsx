import { Sparkles } from "lucide-react";
import Link from "next/link";
import { productName } from "@/lib/constants";

export function AppLogo() {
  return (
    <Link className="flex items-center gap-3" href="/">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-soft">
        <Sparkles className="h-5 w-5" />
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-medium uppercase tracking-[0.25em] text-muted-foreground">
          Predictive Consumption
        </span>
        <span className="text-lg font-semibold tracking-tight">{productName}</span>
      </span>
    </Link>
  );
}
