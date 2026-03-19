"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TripStatus } from "@prisma/client";
import { AlertTriangle, Briefcase, LoaderCircle, MapPin, PackageCheck, RefreshCcw, Trash2 } from "lucide-react";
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
import {
  addManualTripPackingItemAction,
  deleteTripPackingItemAction,
  regenerateTripPackingAction,
  updateTripPackingItemAction,
  updateTripStatusAction,
} from "@/features/packing/actions";
import { addManualTripPackingItemSchema, type AddManualTripPackingItemValues } from "@/features/packing/schemas";
import type { TripDetailData } from "@/features/packing/types";
import { notify } from "@/lib/toast";

type TripPlanDetailProps = {
  data: TripDetailData;
};

function formatDate(value: Date | null) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export function TripPlanDetail({ data }: TripPlanDetailProps) {
  const router = useRouter();
  const [isRegenerating, startRegenerating] = useTransition();
  const [isUpdatingStatus, startStatusTransition] = useTransition();
  const [pendingItemId, startItemTransition] = useTransition();
  const [isAddingManualItem, startManualItemTransition] = useTransition();

  const form = useForm<AddManualTripPackingItemValues>({
    resolver: zodResolver(addManualTripPackingItemSchema),
    defaultValues: {
      tripId: data.trip?.id ?? "",
      name: "",
      quantity: 1,
      notes: "",
    },
  });

  if (!data.trip) {
    return (
      <EmptyState
        title="Trip plan not found"
        description="This plan may have been removed or does not belong to the current account."
        icon={Briefcase}
      />
    );
  }

  function togglePacked(itemId: string, packed: boolean, quantity: number, notes: string | null) {
    startItemTransition(async () => {
      const result = await updateTripPackingItemAction({
        itemId,
        packed: !packed,
        quantity,
        notes: notes ?? "",
      });

      if (!result.success) {
        notify.error("Packing item could not be updated", result.message);
        return;
      }

      notify.success("Trip updated", result.message);
      router.refresh();
    });
  }

  function removeItem(itemId: string) {
    startItemTransition(async () => {
      const result = await deleteTripPackingItemAction({ itemId });

      if (!result.success) {
        notify.error("Packing item could not be removed", result.message);
        return;
      }

      notify.success("Trip updated", result.message);
      router.refresh();
    });
  }

  function regeneratePlan() {
    startRegenerating(async () => {
      const result = await regenerateTripPackingAction({ tripId: data.trip!.id });

      if (!result.success) {
        notify.error("Packing list could not be regenerated", result.message);
        return;
      }

      notify.success("Trip updated", result.message);
      router.refresh();
    });
  }

  function updateStatus(status: TripStatus) {
    startStatusTransition(async () => {
      const result = await updateTripStatusAction({
        tripId: data.trip!.id,
        status,
      });

      if (!result.success) {
        notify.error("Trip status could not be updated", result.message);
        return;
      }

      notify.success("Trip updated", result.message);
      router.refresh();
    });
  }

  const onManualSubmit = form.handleSubmit((values) => {
    startManualItemTransition(async () => {
      const result = await addManualTripPackingItemAction(values);

      if (!result.success) {
        notify.error("Custom item could not be added", result.message);
        return;
      }

      notify.success("Trip updated", result.message);
      form.reset({
        tripId: data.trip!.id,
        name: "",
        quantity: 1,
        notes: "",
      });
      router.refresh();
    });
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge>{data.trip.tripType.replaceAll("_", " ")}</Badge>
            <Badge variant="outline">{data.trip.status}</Badge>
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{data.trip.title}</h1>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              <MapPin className="mr-1 inline h-4 w-4" />
              {data.trip.destination} · {formatDate(data.trip.startDate)} to {formatDate(data.trip.endDate)}
            </p>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {data.trip.weatherSummary || "Weather summary unavailable"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <NativeSelect
            value={data.trip.status}
            onChange={(event) => updateStatus(event.target.value as TripStatus)}
            disabled={isUpdatingStatus}
            className="w-auto min-w-[10rem]"
          >
            <option value={TripStatus.DRAFT}>DRAFT</option>
            <option value={TripStatus.READY}>READY</option>
            <option value={TripStatus.ARCHIVED}>ARCHIVED</option>
          </NativeSelect>
          <Button type="button" variant="outline" onClick={regeneratePlan} disabled={isRegenerating}>
            {isRegenerating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCcw className="mr-2 h-4 w-4" />}
            Regenerate plan
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PackageCheck className="h-5 w-5 text-primary" />
                Packing list
              </CardTitle>
              <CardDescription>
                Recommended and manual items for this trip. Toggle packed status as you load your bag.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.packingItems.length ? (
                data.packingItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {item.recommended ? <Badge>Recommended</Badge> : <Badge variant="outline">Manual</Badge>}
                          <Badge variant="outline">Qty {item.quantity}</Badge>
                          {item.category ? <Badge variant="outline">{item.category.replaceAll("_", " ")}</Badge> : null}
                          {item.status ? <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge> : null}
                        </div>
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          {item.notes ? (
                            <p className="mt-1 text-sm text-muted-foreground">{item.notes}</p>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={item.packed ? "default" : "outline"}
                          onClick={() => togglePacked(item.id, item.packed, item.quantity, item.notes)}
                          disabled={pendingItemId}
                        >
                          {item.packed ? "Packed" : "Mark packed"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => removeItem(item.id)}
                          disabled={pendingItemId}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No packing items yet"
                  description="Regenerate the plan or add a manual item to start building this trip list."
                  icon={Briefcase}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Trip signals</CardTitle>
              <CardDescription>Deterministic reasons used to build the current plan.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.reasons.map((reason) => (
                <div key={reason} className="rounded-[1.25rem] border border-border/70 bg-background/80 px-4 py-3 text-sm text-muted-foreground">
                  {reason}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Missing items</CardTitle>
              <CardDescription>Coverage gaps that may require substitution or a future purchase.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.missingItems.length ? (
                data.missingItems.map((gap) => (
                  <div key={gap.title} className="rounded-[1.25rem] border border-amber-300/40 bg-amber-500/5 px-4 py-3">
                    <p className="font-medium">{gap.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{gap.reason}</p>
                    <p className="mt-2 text-sm">Missing quantity: {gap.missingQuantity}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No major packing gaps detected.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-700" />
                Excluded items
              </CardTitle>
              <CardDescription>Unavailable or laundry-conflicted pieces were filtered out automatically.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.excludedItems.length ? (
                data.excludedItems.map((item) => (
                  <div key={item.id} className="rounded-[1.25rem] border border-border/70 bg-background/80 px-4 py-3">
                    <p className="font-medium">{item.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.reason}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No current wardrobe conflicts detected.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add manual item</CardTitle>
              <CardDescription>Add toiletries, documents, or any custom travel item the wardrobe graph does not model.</CardDescription>
            </CardHeader>
            <CardContent>
              <form noValidate className="space-y-4" onSubmit={onManualSubmit}>
                <input type="hidden" {...form.register("tripId")} />
                <div className="space-y-2">
                  <Label htmlFor="manual-item-name">Item name</Label>
                  <Input id="manual-item-name" placeholder="Passport pouch" {...form.register("name")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-item-quantity">Quantity</Label>
                  <Input id="manual-item-quantity" type="number" min={1} max={20} {...form.register("quantity")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-item-notes">Notes</Label>
                  <Input id="manual-item-notes" placeholder="Keep in carry-on" {...form.register("notes")} />
                </div>
                <Button type="submit" disabled={isAddingManualItem}>
                  {isAddingManualItem ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Add manual item
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
