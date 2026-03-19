"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  BookOpen,
  CircleHelp,
  Info,
  LoaderCircle,
  LogOut,
  ShieldAlert,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import {
  cancelAccountDeletionRequestAction,
  requestAccountDeletionAction,
} from "@/features/account/actions";
import {
  accountDeletionRequestSchema,
  type AccountDeletionRequestValues,
} from "@/features/account/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { notify } from "@/lib/toast";

type SettingsSupportPanelProps = {
  appInfo: {
    version: string;
    environment: string;
    nextVersion: string;
  };
  dataStats: {
    clothingItems: number;
    outfits: number;
    trips: number;
  };
  deletionRequest: {
    status: "PENDING" | "CANCELLED";
    requestedAt: Date;
    cancelledAt: Date | null;
  } | null;
};

function formatDate(value: Date | null) {
  if (!value) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(value);
}

export function SettingsSupportPanel({
  appInfo,
  dataStats,
  deletionRequest,
}: SettingsSupportPanelProps) {
  const router = useRouter();
  const [isSubmitting, startSubmitTransition] = useTransition();
  const [isCancelling, startCancelTransition] = useTransition();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AccountDeletionRequestValues>({
    resolver: zodResolver(accountDeletionRequestSchema),
    defaultValues: {
      confirmation: "",
      reason: "",
    },
  });

  function submitDeletionRequest(values: AccountDeletionRequestValues) {
    startSubmitTransition(async () => {
      const result = await requestAccountDeletionAction(values);

      if (!result.success) {
        Object.entries(result.fieldErrors ?? {}).forEach(([field, messages]) => {
          if (!messages?.length) {
            return;
          }

          setError(field as keyof AccountDeletionRequestValues, {
            type: "server",
            message: messages[0],
          });
        });
        notify.error("Deletion request failed", result.message);
        return;
      }

      notify.success("Deletion request recorded", result.message);
      reset();
      router.refresh();
    });
  }

  function cancelDeletionRequest() {
    startCancelTransition(async () => {
      const result = await cancelAccountDeletionRequestAction();

      if (!result.success) {
        notify.error("Could not cancel request", result.message);
        return;
      }

      notify.success("Deletion request cancelled", result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <CircleHelp className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-xl">Help and about</CardTitle>
              <CardDescription>Practical guidance and release information.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
            <div className="flex items-center gap-2 font-medium">
              <BookOpen className="h-4 w-4 text-primary" />
              How this release works
            </div>
            <p className="mt-2 text-muted-foreground">
              Smart Closet AI currently supports wardrobe management, outfits, laundry,
              shopping guidance, packing, and in-app reminders using deterministic logic
              and privacy-aware settings.
            </p>
          </div>
          <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
            <div className="flex items-center gap-2 font-medium">
              <Info className="h-4 w-4 text-primary" />
              Build information
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">App version</p>
                <p className="mt-1 font-medium">{appInfo.version}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Environment</p>
                <p className="mt-1 font-medium">{appInfo.environment}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Next runtime</p>
                <p className="mt-1 font-medium">{appInfo.nextVersion}</p>
              </div>
            </div>
          </div>
          <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
            <p className="font-medium">Stored data summary</p>
            <p className="mt-2 text-muted-foreground">
              {dataStats.clothingItems} clothing items, {dataStats.outfits} outfits, {dataStats.trips} trips.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-xl">Session and account</CardTitle>
            <CardDescription>Sign out safely or start an account-deletion request.</CardDescription>
          </div>
          <Button variant="outline" onClick={() => signOut({ callbackUrl: "/login" })}>
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-[1.25rem] border border-amber-300/40 bg-amber-500/5 p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 text-amber-700" />
              <div>
                <p className="font-medium">Delete-account architecture hook</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  This release records an explicit deletion request but does not automatically remove data.
                  That makes the flow safe for manual review and future background processing.
                </p>
              </div>
            </div>
          </div>

          {deletionRequest?.status === "PENDING" ? (
            <div className="rounded-[1.25rem] border border-destructive/20 bg-destructive/5 p-4 text-sm">
              <p className="font-medium text-destructive">Deletion request pending</p>
              <p className="mt-2 text-muted-foreground">
                Requested on {formatDate(deletionRequest.requestedAt)}. No data has been deleted yet.
              </p>
              <div className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={cancelDeletionRequest}
                  disabled={isCancelling}
                >
                  {isCancelling ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Cancel request
                </Button>
              </div>
            </div>
          ) : (
            <form noValidate className="space-y-4" onSubmit={handleSubmit(submitDeletionRequest)}>
              <div className="space-y-2">
                <Label htmlFor="deletion-reason">Reason (optional)</Label>
                <Textarea
                  id="deletion-reason"
                  placeholder="Tell us why you want to close the account."
                  {...register("reason")}
                />
                {errors.reason ? (
                  <p className="text-sm text-destructive">{errors.reason.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="deletion-confirmation">
                  Type DELETE MY ACCOUNT to request deletion
                </Label>
                <Input
                  id="deletion-confirmation"
                  placeholder="DELETE MY ACCOUNT"
                  {...register("confirmation")}
                />
                {errors.confirmation ? (
                  <p className="text-sm text-destructive">{errors.confirmation.message}</p>
                ) : null}
              </div>
              <Button type="submit" variant="destructive" disabled={isSubmitting}>
                {isSubmitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <AlertTriangle className="mr-2 h-4 w-4" />}
                Request account deletion
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
