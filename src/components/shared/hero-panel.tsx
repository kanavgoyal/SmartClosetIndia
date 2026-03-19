"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { demoMetrics, platformPillars, productTagline } from "@/lib/constants";

export function HeroPanel() {
  return (
    <section className="container px-4 py-10 md:px-6 md:py-16 xl:py-20">
      <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="space-y-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-4 py-2 text-sm text-muted-foreground shadow-sm backdrop-blur-md">
            <Sparkles className="h-4 w-4 text-primary" />
            Production foundation for wardrobe and packing intelligence
          </div>
          <div className="space-y-5">
            <h1 className="max-w-3xl text-balance text-4xl font-semibold leading-[0.96] tracking-[-0.05em] md:text-6xl xl:text-[4.35rem]">
              Build a smarter relationship with everything you own.
            </h1>
            <p className="max-w-2xl text-lg leading-8 text-muted-foreground md:text-xl">
              {productTagline}
            </p>
          </div>
          <div className="grid max-w-2xl gap-3 sm:grid-cols-3">
            <div className="rounded-[1.35rem] border border-border/70 bg-card/70 p-4 shadow-sm backdrop-blur-md">
              <p className="eyebrow-label">Today</p>
              <p className="mt-3 text-base font-semibold tracking-[-0.03em]">
                Faster what-to-wear decisions
              </p>
            </div>
            <div className="rounded-[1.35rem] border border-border/70 bg-card/70 p-4 shadow-sm backdrop-blur-md">
              <p className="eyebrow-label">Next</p>
              <p className="mt-3 text-base font-semibold tracking-[-0.03em]">
                Packing intelligence for real trips
              </p>
            </div>
            <div className="rounded-[1.35rem] border border-border/70 bg-card/70 p-4 shadow-sm backdrop-blur-md">
              <p className="eyebrow-label">Later</p>
              <p className="mt-3 text-base font-semibold tracking-[-0.03em]">
                Personal asset graph for smarter buying
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                Create account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.45, ease: "easeOut" }}
          className="space-y-4"
        >
          <Card className="overflow-hidden border-border/70">
            <CardContent className="space-y-6 p-6">
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                {demoMetrics.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4 shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <p className="eyebrow-label">{metric.label}</p>
                    <p className="mt-3 text-3xl font-semibold tracking-[-0.04em]">{metric.value}</p>
                    <p className="mt-2 text-sm font-medium text-primary">{metric.change}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-semibold tracking-[-0.03em]">
                    Auth and onboarding now feel like product, not setup
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    Create an account, shape your preferences, and move directly into a dashboard
                    built for repeat daily use.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div id="platform-pillars" className="mt-14 grid gap-4 md:grid-cols-3">
        {platformPillars.map((pillar, index) => (
          <motion.div
            key={pillar.title}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 * index, duration: 0.35, ease: "easeOut" }}
          >
            <Card className="h-full">
              <CardContent className="space-y-4 p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
                  <pillar.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold tracking-[-0.03em]">{pillar.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {pillar.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
