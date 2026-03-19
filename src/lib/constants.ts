import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  LayoutDashboard,
  Layers3,
  Package2,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  WashingMachine,
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
};

export const dashboardNavItems: NavItem[] = [
  { title: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { title: "Closet", href: "/dashboard/closet", icon: Shirt },
  { title: "Outfits", href: "/dashboard/outfits", icon: Layers3 },
  { title: "Laundry", href: "/dashboard/laundry", icon: WashingMachine },
  { title: "Packing", href: "/dashboard/packing", icon: Briefcase },
  { title: "Shopping", href: "/dashboard/shopping", icon: ShoppingBag },
  { title: "Insights", href: "/dashboard/insights", icon: Sparkles },
  { title: "Settings", href: "/dashboard/settings", icon: Settings },
];

export const productName = "Smart Closet AI";
export const productTagline =
  "Wardrobe intelligence and packing intelligence for your personal asset graph.";

export const demoMetrics = [
  { label: "Organized assets", value: "128", change: "+12 this week" },
  { label: "Packing confidence", value: "94%", change: "Weather-aware recommendations" },
  { label: "Cost-per-wear insights", value: "18", change: "High-value usage signals" },
];

export const platformPillars = [
  {
    title: "Wardrobe Intelligence",
    description:
      "Catalog garments, understand use frequency, and surface what deserves rotation.",
    icon: Shirt,
  },
  {
    title: "Packing Intelligence",
    description:
      "Build trip-ready lists with contextual suggestions, constraints, and fallback plans.",
    icon: Package2,
  },
  {
    title: "Asset Graph",
    description:
      "Connect purchases, usage patterns, services, and recommendations as the platform expands.",
    icon: Sparkles,
  },
];
