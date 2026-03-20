"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ClothingItemStatus,
  LaundryBatchStatus,
  LaundryServiceType,
} from "@prisma/client";
import { CheckCircle2, Clock3, LoaderCircle, Shirt, TimerReset, WashingMachine } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import {
  createLaundryBatchAction,
  markLaundryBatchReturnedAction,
} from "@/features/laundry/actions";
import {
  createLaundryBatchSchema,
  type CreateLaundryBatchValues,
} from "@/features/laundry/schemas";
import type { LaundryBatchSummary, LaundrySelectableItem } from "@/features/laundry/queries";
import { filterLaundryBatchesByView } from "@/features/laundry/queries";
import {
  getClothingItemStatusForLaundryService,
  getLaundryServiceTypeLabel,
} from "@/features/laundry/service";
import { canTransitionClothingItemStatus, getClothingItemStatusLabel } from "@/features/wardrobe/status";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type LaundryDashboardProps = {
  batches: LaundryBatchSummary[];
  selectableItems: LaundrySelectableItem[];
};

const serviceTypeOptions = [
  LaundryServiceType.LAUNDRY,
  LaundryServiceType.DRY_CLEAN,
  LaundryServiceType.IRONING,
  LaundryServiceType.ALTERATION,
] as const;

const batchViewOptions = [
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "all", label: "All" },
] as const;

const defaultValues: CreateLaundryBatchValues = {
  name: "",
  serviceType: LaundryServiceType.LAUNDRY,
  vendorName: "",
  sentAt: new Date().toISOString().slice(0, 10),
  expectedReturnAt: "",
  notes: "",
  itemIds: [],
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

function categoryLabel(category: string) {
  return category.replaceAll("_", " ");
}

function statusTone(status: LaundryBatchStatus, delayed: boolean) {
  if (delayed) {
    return "outline" as const;
  }

  if (status === LaundryBatchStatus.RETURNED) {
    return "default" as const;
  }

  return "outline" as const;
}

export function LaundryDashboard({ batches, selectableItems }: LaundryDashboardProps) {
  const router = useRouter();
  const [view, setView] = useState<"active" | "completed" | "all">("active");
  const [search, setSearch] = useState("");
  const [isSaving, startSaveTransition] = useTransition();
  const [returningBatchId, setReturningBatchId] = useState<string | null>(null);

  const form = useForm<CreateLaundryBatchValues>({
    resolver: zodResolver(createLaundryBatchSchema),
    defaultValues,
  });

  const selectedItemIds = form.watch("itemIds");
  const selectedServiceType = form.watch("serviceType");
  const nextStatus = getClothingItemStatusForLaundryService(selectedServiceType);

  const eligibleSelectableItems = useMemo(() => {
    return selectableItems.filter((item) => canTransitionClothingItemStatus(item.status, nextStatus));
  }, [nextStatus, selectableItems]);

  const filteredSelectableItems = useMemo(() => {
    return eligibleSelectableItems.filter((item) => {
      if (!search.trim()) {
        return true;
      }

      const query = search.trim().toLowerCase();
      return [item.name, item.brand, item.primaryColor, item.category, item.status]
        .map((value) => value?.toString() ?? "")
        .filter((value) => value.length > 0)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [eligibleSelectableItems, search]);

  const visibleBatches = useMemo(
    () => filterLaundryBatchesByView(batches, view),
    [batches, view],
  );

  function toggleItem(itemId: string) {
    const current = form.getValues("itemIds");
    const next = current.includes(itemId)
      ? current.filter((value) => value !== itemId)
      : [...current, itemId];

    form.setValue("itemIds", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  const onSubmit = form.handleSubmit((values) => {
    startSaveTransition(async () => {
      const result = await createLaundryBatchAction(values);

      if (!result.success) {
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, messages]) => {
            if (!messages?.length) {
              return;
            }

            form.setError(field as keyof CreateLaundryBatchValues, {
              type: "server",
              message: messages[0],
            });
          });
        }
        notify.error("Laundry batch could not be created", result.message);
        return;
      }

      notify.success("Laundry batch created", result.message);
      form.reset(defaultValues);
      router.refresh();
    });
  });

  function markReturned(batchId: string) {
    setReturningBatchId(batchId);

    void markLaundryBatchReturnedAction({
      batchId,
      actualReturnAt: new Date().toISOString().slice(0, 10),
      returnItemStatus: ClothingItemStatus.AVAILABLE,
      notes: "",
    }).then((result) => {
      setReturningBatchId(null);

      if (!result.success) {
        notify.error("Could not mark batch returned", result.message);
        return;
      }

      notify.success("Laundry batch returned", result.message);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardHeader className="space-y-3">
          <Badge>Laundry intake</Badge>
          <div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <WashingMachine className="h-5 w-5 text-primary" />
              Create a laundry batch
            </CardTitle>
            <CardDescription className="mt-2">
              Move wardrobe items into laundry, dry clean, ironing, or alteration while keeping availability in sync.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <form noValidate className="space-y-6" onSubmit={onSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="laundry-name">Batch name</Label>
                <Input id="laundry-name" placeholder="Weekend refresh" {...form.register("name")} />
                {form.formState.errors.name ? (
                  <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="laundry-service-type">Service type</Label>
                <NativeSelect id="laundry-service-type" {...form.register("serviceType")}>
                  {serviceTypeOptions.map((serviceType) => (
                    <option key={serviceType} value={serviceType}>
                      {getLaundryServiceTypeLabel(serviceType)}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="laundry-vendor">Vendor</Label>
                <Input id="laundry-vendor" placeholder="Urban Press" {...form.register("vendorName")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="laundry-sent-at">Sent date</Label>
                <Input id="laundry-sent-at" type="date" {...form.register("sentAt")} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="laundry-return-at">Expected return</Label>
                <Input id="laundry-return-at" type="date" {...form.register("expectedReturnAt")} />
                {form.formState.errors.expectedReturnAt ? (
                  <p className="text-sm text-destructive">{form.formState.errors.expectedReturnAt.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="laundry-notes">Notes</Label>
              <Textarea
                id="laundry-notes"
                rows={3}
                placeholder="Special handling notes, vendor reminders, or service context."
                {...form.register("notes")}
              />
            </div>

            <div className="rounded-[1.5rem] border border-border/70 bg-secondary/25 p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <p className="font-medium">Eligible wardrobe items</p>
                  <p className="text-sm text-muted-foreground">
                    Only items that can safely move into {getClothingItemStatusLabel(nextStatus)} are shown.
                  </p>
                </div>
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search wardrobe items"
                  className="w-full max-w-sm"
                />
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {filteredSelectableItems.length ? (
                  filteredSelectableItems.map((item) => {
                    const isSelected = selectedItemIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleItem(item.id)}
                        className={cn(
                          "flex items-start gap-4 rounded-[1.25rem] border p-4 text-left transition",
                          isSelected
                            ? "border-primary bg-primary/5 shadow-soft"
                            : "border-border/70 bg-background/80 hover:border-primary/40 hover:bg-secondary/40",
                        )}
                      >
                        <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[1rem] bg-secondary/60">
                          {item.imageUrl ? (
                            <WardrobeImage
                              src={item.imageUrl}
                              alt={item.name}
                              name={item.name}
                              category={item.category}
                              color={item.primaryColor}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Shirt className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="outline">{categoryLabel(item.category)}</Badge>
                            <Badge variant="outline">{getClothingItemStatusLabel(item.status)}</Badge>
                          </div>
                          <p className="truncate font-medium">{item.name}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {[item.brand, item.primaryColor].filter(Boolean).join(" / ") || "Wardrobe item"}
                          </p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="rounded-[1.25rem] border border-dashed border-border/70 bg-background/70 p-6 text-sm text-muted-foreground md:col-span-2">
                    No wardrobe items can move into this service state right now.
                  </div>
                )}
              </div>

              {form.formState.errors.itemIds ? (
                <p className="mt-3 text-sm text-destructive">{form.formState.errors.itemIds.message}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                Create batch
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader className="space-y-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Clock3 className="h-5 w-5 text-primary" />
                Laundry dashboard
              </CardTitle>
              <CardDescription className="mt-2">
                Track active batches, returns, and delays while item availability stays synchronized with wardrobe status.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              {batchViewOptions.map((option) => (
                <Button
                  key={option.id}
                  type="button"
                  size="sm"
                  variant={view === option.id ? "default" : "outline"}
                  onClick={() => setView(option.id)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {visibleBatches.length ? (
              visibleBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="rounded-[1.35rem] border border-border/70 bg-background/80 p-4"
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-2">
                          <Badge>{batch.serviceTypeLabel}</Badge>
                          <Badge variant={statusTone(batch.status, batch.delayed)}>
                            {batch.delayed ? "Delayed" : batch.status.replaceAll("_", " ")}
                          </Badge>
                          <Badge variant="outline">{batch.itemCount} items</Badge>
                        </div>
                        <div>
                          <p className="font-semibold">{batch.name || `${batch.serviceTypeLabel} batch`}</p>
                          <p className="text-sm text-muted-foreground">
                            {[batch.vendorName, `Sent ${formatDate(batch.sentAt)}`]
                              .filter(Boolean)
                              .join(" / ")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Expected return: {formatDate(batch.expectedReturnAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild type="button" size="sm" variant="outline">
                          <Link href={`/dashboard/laundry/${batch.id}`}>View batch</Link>
                        </Button>
                        {batch.status !== LaundryBatchStatus.RETURNED &&
                        batch.status !== LaundryBatchStatus.CANCELLED ? (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => markReturned(batch.id)}
                            disabled={returningBatchId === batch.id}
                          >
                            {returningBatchId === batch.id ? (
                              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="mr-2 h-4 w-4" />
                            )}
                            Mark returned
                          </Button>
                        ) : null}
                      </div>
                    </div>

                    {batch.delayed ? (
                      <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                        This batch is past its expected return date.
                      </div>
                    ) : null}

                    {batch.notes ? (
                      <p className="text-sm text-muted-foreground">{batch.notes}</p>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title={view === "completed" ? "No completed batches yet" : "No active laundry batches"}
                description="Create a laundry batch from your wardrobe items to start tracking service progress and returns."
                icon={TimerReset}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
