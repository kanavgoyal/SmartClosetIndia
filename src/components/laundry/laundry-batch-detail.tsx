"use client";

import { ClothingItemStatus, LaundryBatchStatus } from "@prisma/client";
import { AlertTriangle, CheckCircle2, LoaderCircle, PackageCheck, RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markLaundryBatchReturnedAction, updateLaundryBatchStatusAction } from "@/features/laundry/actions";
import type { LaundryBatchDetail } from "@/features/laundry/queries";
import { getClothingItemStatusLabel } from "@/features/wardrobe/status";
import { notify } from "@/lib/toast";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type LaundryBatchDetailProps = {
  batch: LaundryBatchDetail;
};

const progressStatuses = [
  LaundryBatchStatus.SENT,
  LaundryBatchStatus.IN_SERVICE,
  LaundryBatchStatus.READY_FOR_RETURN,
] as const;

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

export function LaundryBatchDetailView({ batch }: LaundryBatchDetailProps) {
  const router = useRouter();
  const [isUpdating, startUpdateTransition] = useTransition();
  const [isReturning, startReturnTransition] = useTransition();
  const [pendingStatus, setPendingStatus] = useState<LaundryBatchStatus | null>(null);

  const delayed =
    Boolean(batch.expectedReturnAt && batch.expectedReturnAt < new Date()) &&
    batch.status !== LaundryBatchStatus.RETURNED &&
    batch.status !== LaundryBatchStatus.CANCELLED;

  function moveToStatus(status: LaundryBatchStatus) {
    setPendingStatus(status);

    startUpdateTransition(async () => {
      const result = await updateLaundryBatchStatusAction({
        batchId: batch.id,
        status,
        expectedReturnAt: batch.expectedReturnAt ? batch.expectedReturnAt.toISOString().slice(0, 10) : "",
        notes: batch.notes ?? "",
      });

      setPendingStatus(null);

      if (!result.success) {
        notify.error("Laundry batch update failed", result.message);
        return;
      }

      notify.success("Laundry batch updated", result.message);
      router.refresh();
    });
  }

  function markReturned() {
    startReturnTransition(async () => {
      const result = await markLaundryBatchReturnedAction({
        batchId: batch.id,
        actualReturnAt: new Date().toISOString().slice(0, 10),
        returnItemStatus: ClothingItemStatus.AVAILABLE,
        notes: batch.notes ?? "",
      });

      if (!result.success) {
        notify.error("Could not mark batch returned", result.message);
        return;
      }

      notify.success("Laundry batch returned", result.message);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Badge>{batch.serviceTypeLabel}</Badge>
            <Badge variant="outline">{batch.status.replaceAll("_", " ")}</Badge>
            {delayed ? <Badge variant="outline" className="border-destructive/40 text-destructive">Delayed</Badge> : null}
          </div>
          <div>
            <CardTitle className="text-2xl">{batch.name || `${batch.serviceTypeLabel} batch`}</CardTitle>
            <CardDescription className="mt-2">
              {batch.vendorName || "No vendor set"} / Sent {formatDate(batch.sentAt)}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {delayed ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              This batch is overdue compared with its expected return date.
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
              <p className="text-sm text-muted-foreground">Expected return</p>
              <p className="mt-2 font-medium">{formatDate(batch.expectedReturnAt)}</p>
            </div>
            <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
              <p className="text-sm text-muted-foreground">Actual return</p>
              <p className="mt-2 font-medium">{formatDate(batch.actualReturnAt)}</p>
            </div>
          </div>

          {batch.notes ? (
            <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4 text-sm text-muted-foreground">
              {batch.notes}
            </div>
          ) : null}

          <div className="space-y-3">
            <p className="text-sm font-medium">Batch actions</p>
            <div className="flex flex-wrap gap-2">
              {progressStatuses.map((status) => (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={batch.status === status ? "default" : "outline"}
                  onClick={() => moveToStatus(status)}
                  disabled={
                    isUpdating ||
                    isReturning ||
                    batch.status === LaundryBatchStatus.RETURNED ||
                    batch.status === LaundryBatchStatus.CANCELLED ||
                    batch.status === status
                  }
                >
                  {isUpdating && pendingStatus === status ? (
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-2 h-4 w-4" />
                  )}
                  {status.replaceAll("_", " ")}
                </Button>
              ))}
              {batch.status !== LaundryBatchStatus.RETURNED &&
              batch.status !== LaundryBatchStatus.CANCELLED ? (
                <Button type="button" size="sm" onClick={markReturned} disabled={isUpdating || isReturning}>
                  {isReturning ? (
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <PackageCheck className="mr-2 h-4 w-4" />
                  )}
                  Mark returned
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            Batch items
          </CardTitle>
          <CardDescription>
            Item history is preserved so wardrobe status can be safely restored when the batch comes back.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {batch.items.map((item) => (
            <div
              key={item.id}
              className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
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
                    <PackageCheck className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {[item.category.replaceAll("_", " "), item.brand].filter(Boolean).join(" / ")}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">Current: {getClothingItemStatusLabel(item.currentStatus)}</Badge>
                    {item.statusBeforeService ? (
                      <Badge variant="outline">
                        Before: {getClothingItemStatusLabel(item.statusBeforeService)}
                      </Badge>
                    ) : null}
                    {item.statusAppliedOnSend ? (
                      <Badge variant="outline">
                        Sent as: {getClothingItemStatusLabel(item.statusAppliedOnSend)}
                      </Badge>
                    ) : null}
                    {item.statusAfterReturn ? (
                      <Badge variant="outline">
                        Returned as: {getClothingItemStatusLabel(item.statusAfterReturn)}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {delayed ? (
            <div className="rounded-[1.25rem] border border-dashed border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertTriangle className="mr-2 inline h-4 w-4" />
              One or more items are still out past the expected return window.
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
