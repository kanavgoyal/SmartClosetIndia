"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TripType } from "@prisma/client";
import { Briefcase, CalendarRange, LoaderCircle, MapPin, PlaneTakeoff } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createTripAction } from "@/features/packing/actions";
import { packingOccasionOptions, tripTypeOptions } from "@/features/packing/constants";
import { createTripSchema, type CreateTripValues } from "@/features/packing/schemas";
import type { TripSummary } from "@/features/packing/types";
import { notify } from "@/lib/toast";

type PackingDashboardProps = {
  trips: TripSummary[];
};

const defaultValues: CreateTripValues = {
  title: "",
  destination: "",
  startDate: "",
  endDate: "",
  tripType: TripType.LEISURE,
  occasionMix: ["Everyday"],
  notes: "",
};

function formatDate(value: Date | null) {
  if (!value) {
    return "Dates not set";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(value);
}

export function PackingDashboard({ trips }: PackingDashboardProps) {
  const router = useRouter();
  const [isSaving, startSaveTransition] = useTransition();
  const form = useForm<CreateTripValues>({
    resolver: zodResolver(createTripSchema),
    defaultValues,
  });

  const occasionMix = form.watch("occasionMix");

  function toggleOccasion(value: PackingOccasionOption) {
    const current = form.getValues("occasionMix");
    const next = current.includes(value)
      ? current.filter((occasion) => occasion !== value)
      : [...current, value];

    form.setValue("occasionMix", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  const onSubmit = form.handleSubmit((values) => {
    startSaveTransition(async () => {
      const result = await createTripAction(values);

      if (!result.success) {
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, messages]) => {
            if (!messages?.length) {
              return;
            }

            form.setError(field as keyof CreateTripValues, {
              type: "server",
              message: messages[0],
            });
          });
        }

        notify.error("Trip plan could not be created", result.message);
        return;
      }

      notify.success("Trip planned", result.message);
      form.reset(defaultValues);
      router.refresh();
    });
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader className="space-y-3">
          <Badge>Trip planner</Badge>
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <PlaneTakeoff className="h-5 w-5 text-primary" />
              Create a trip plan
            </CardTitle>
            <CardDescription className="mt-2">
              Build a deterministic packing recommendation from your wardrobe graph, trip context, and availability rules.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form noValidate className="space-y-6" onSubmit={onSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="trip-title">Trip name</Label>
                <Input id="trip-title" placeholder="Goa long weekend" {...form.register("title")} />
                {form.formState.errors.title ? (
                  <p className="text-sm text-destructive">{form.formState.errors.title.message}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="trip-destination">Destination</Label>
                <Input id="trip-destination" placeholder="Goa" {...form.register("destination")} />
                {form.formState.errors.destination ? (
                  <p className="text-sm text-destructive">{form.formState.errors.destination.message}</p>
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="trip-start">Start date</Label>
                <Input id="trip-start" type="date" {...form.register("startDate")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="trip-end">End date</Label>
                <Input id="trip-end" type="date" {...form.register("endDate")} />
                {form.formState.errors.endDate ? (
                  <p className="text-sm text-destructive">{form.formState.errors.endDate.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="trip-type">Trip type</Label>
                <NativeSelect id="trip-type" {...form.register("tripType")}>
                  {tripTypeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option.replaceAll("_", " ")}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Occasion mix</Label>
              <div className="flex flex-wrap gap-2">
                {packingOccasionOptions.map((option) => {
                  const selected = occasionMix.includes(option);

                  return (
                    <Button
                      key={option}
                      type="button"
                      size="sm"
                      variant={selected ? "default" : "outline"}
                      onClick={() => toggleOccasion(option)}
                    >
                      {option}
                    </Button>
                  );
                })}
              </div>
              {form.formState.errors.occasionMix ? (
                <p className="text-sm text-destructive">{form.formState.errors.occasionMix.message}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="trip-notes">Notes</Label>
              <Textarea
                id="trip-notes"
                rows={4}
                placeholder="Dress code, expected activities, or any context you want the planner to respect."
                {...form.register("notes")}
              />
            </div>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Briefcase className="mr-2 h-4 w-4" />}
              Create trip plan
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Saved trip plans</CardTitle>
          <CardDescription>
            Open an existing plan to review packing recommendations, missing items, and manual edits.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {trips.length ? (
            trips.map((trip) => (
              <div
                key={trip.id}
                className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <Badge>{trip.tripType.replaceAll("_", " ")}</Badge>
                        <Badge variant="outline">{trip.status}</Badge>
                        <Badge variant="outline">
                          {trip.packedCount}/{trip.itemCount} packed
                        </Badge>
                      </div>
                      <div>
                        <p className="font-semibold">{trip.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          <MapPin className="mr-1 inline h-4 w-4" />
                          {trip.destination || "Destination not set"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          <CalendarRange className="mr-1 inline h-4 w-4" />
                          {formatDate(trip.startDate)} to {formatDate(trip.endDate)}
                        </p>
                      </div>
                    </div>
                    <Button asChild type="button" variant="outline">
                      <Link href={`/dashboard/packing/${trip.id}`}>Open plan</Link>
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {trip.occasionMix.map((occasion) => (
                      <Badge key={occasion} variant="outline">
                        {occasion}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              title="No trip plans yet"
              description="Create your first trip to get a wardrobe-aware packing list with missing-item and conflict detection."
              icon={PlaneTakeoff}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
type PackingOccasionOption = (typeof packingOccasionOptions)[number];
