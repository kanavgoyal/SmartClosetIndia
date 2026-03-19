"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClosetCategory, RecommendationSignal, WishlistPriority, WishlistStatus } from "@prisma/client";
import {
  AlertTriangle,
  BadgeCheck,
  Heart,
  LoaderCircle,
  Pencil,
  ShoppingBag,
  Sparkles,
  Target,
  ThumbsDown,
} from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import {
  saveWishlistItemAction,
  submitWishlistFeedbackAction,
} from "@/features/shopping-intelligence/actions";
import {
  wishlistItemSchema,
  type ShoppingFeedbackValues,
  type WishlistItemValues,
} from "@/features/shopping-intelligence/schemas";
import type {
  ShoppingDashboardData,
  WishlistItemRecord,
} from "@/features/shopping-intelligence/types";
import { RecommendationReasonsPanel } from "@/components/recommendations/recommendation-primitives";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { notify } from "@/lib/toast";

type ShoppingIntelligenceDashboardProps = {
  data: ShoppingDashboardData;
};

const categoryOptions = Object.values(ClosetCategory);
const priorityOptions = Object.values(WishlistPriority);
const statusOptions = Object.values(WishlistStatus);

function getEmptyWishlistValues(): WishlistItemValues {
  return {
    name: "",
    brand: "",
    category: null,
    targetPrice: "",
    currentPrice: "",
    productUrl: "",
    notes: "",
    priority: WishlistPriority.MEDIUM,
    status: WishlistStatus.ACTIVE,
  };
}

function formatPrice(value: number | null) {
  if (value == null) {
    return null;
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function toFormValues(item: WishlistItemRecord): WishlistItemValues {
  return {
    id: item.id,
    name: item.name,
    brand: item.brand ?? "",
    category: item.category ?? null,
    targetPrice: item.targetPrice == null ? "" : item.targetPrice,
    currentPrice: item.currentPrice == null ? "" : item.currentPrice,
    productUrl: item.productUrl ?? "",
    notes: item.notes ?? "",
    priority: item.priority,
    status: item.status,
  };
}

function getDraftName(category: ClosetCategory) {
  return `New ${category.replaceAll("_", " ").toLowerCase()} piece`;
}

export function ShoppingIntelligenceDashboard({
  data,
}: ShoppingIntelligenceDashboardProps) {
  const router = useRouter();
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [isSaving, startSavingTransition] = useTransition();
  const [pendingFeedbackId, setPendingFeedbackId] = useState<string | null>(null);
  const [isFeedbackPending, startFeedbackTransition] = useTransition();

  const insightByWishlistId = useMemo(
    () =>
      new Map(
        data.intelligence.duplicateWarnings
          .filter((insight) => insight.wishlistItemId)
          .map((insight) => [insight.wishlistItemId as string, insight]),
      ),
    [data.intelligence.duplicateWarnings],
  );

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<WishlistItemValues>({
    resolver: zodResolver(wishlistItemSchema),
    defaultValues: getEmptyWishlistValues(),
  });

  function beginCreateFromPurpose(category: ClosetCategory, reason: string) {
    setEditingItemId(null);
    setFormError(null);
    setFormMessage("Draft loaded from recommendation.");
    reset({
      id: undefined,
      name: getDraftName(category),
      brand: "",
      category,
      targetPrice: "",
      currentPrice: "",
      productUrl: "",
      notes: reason,
      priority: WishlistPriority.MEDIUM,
      status: WishlistStatus.ACTIVE,
    });
  }

  function beginEdit(item: WishlistItemRecord) {
    setEditingItemId(item.id);
    setFormError(null);
    setFormMessage(null);
    reset(toFormValues(item));
  }

  function clearForm() {
    setEditingItemId(null);
    setFormError(null);
    setFormMessage(null);
    reset(getEmptyWishlistValues());
  }

  const onSubmit = (values: WishlistItemValues) => {
    setFormError(null);
    setFormMessage(null);

    startSavingTransition(async () => {
      const result = await saveWishlistItemAction(values);

      if (!result.success) {
        setFormError(result.message);
        Object.entries(result.fieldErrors ?? {}).forEach(([field, messages]) => {
          if (!messages?.length) {
            return;
          }

          setError(field as keyof WishlistItemValues, {
            type: "server",
            message: messages[0],
          });
        });
        notify.error("Wishlist save failed", result.message);
        return;
      }

      notify.success("Wishlist updated", result.message);
      setEditingItemId(null);
      setFormError(null);
      reset(getEmptyWishlistValues());
      setFormMessage(result.message);
      router.refresh();
    });
  };

  function submitFeedback(
    wishlistItemId: string,
    signal: ShoppingFeedbackValues["signal"],
  ) {
    setPendingFeedbackId(wishlistItemId);
    startFeedbackTransition(async () => {
      const result = await submitWishlistFeedbackAction({
        wishlistItemId,
        signal,
      });

      setPendingFeedbackId(null);

      if (!result.success) {
        notify.error("Feedback failed", result.message);
        return;
      }

      notify.success("Feedback saved", result.message);
      router.refresh();
    });
  }

  if (data.wardrobeItemCount === 0 && data.wishlistItems.length === 0) {
    return (
      <EmptyState
        title="Shopping guidance needs wardrobe context"
        description="Add a few wardrobe items first so Smart Closet AI can spot gaps, flag duplicates, and estimate whether a purchase will create real new combinations."
        icon={ShoppingBag}
        actionLabel="Add wardrobe items"
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.22),_transparent_45%),linear-gradient(180deg,rgba(255,255,255,0.94),rgba(255,255,255,0.72))]">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Shopping intelligence</Badge>
            <Badge variant="outline">{data.intelligence.gaps.length} gaps</Badge>
            <Badge variant="outline">{data.wishlistItems.length} active wishlist items</Badge>
          </div>
          <div className="pt-2">
            <CardTitle className="text-3xl tracking-tight">Buy with purpose, not guesswork</CardTitle>
            <CardDescription className="mt-3 max-w-3xl">
              Explainable wardrobe gaps, duplicate warnings, and compatibility signals that
              focus on whether a purchase actually improves outfit coverage.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Wardrobe gaps</CardTitle>
              <CardDescription>
                The most important missing layers in your current rotation.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.intelligence.gaps.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {data.intelligence.gaps.map((gap) => (
                    <div
                      key={gap.title}
                      className="rounded-[1.25rem] border border-border/70 bg-background/80 p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <Badge variant={gap.severity === "high" ? "default" : "outline"}>
                          {gap.severity} priority
                        </Badge>
                        <Badge variant="outline">{gap.category.replaceAll("_", " ")}</Badge>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold">{gap.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{gap.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No urgent wardrobe gaps"
                  description="Your current available wardrobe covers the core categories needed for day-to-day outfit generation."
                  icon={BadgeCheck}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Buy-with-purpose recommendations</CardTitle>
              <CardDescription>
                Practical additions that strengthen outfit coverage instead of duplicating what
                you already own.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.intelligence.buyWithPurposeRecommendations.length ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {data.intelligence.buyWithPurposeRecommendations.map((recommendation) => (
                    <div
                      key={recommendation.title}
                      className="rounded-[1.25rem] border border-border/70 bg-background/80 p-5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>Purpose buy</Badge>
                        <Badge variant="outline">
                          Creates about {recommendation.estimatedCombinations} combinations
                        </Badge>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold">{recommendation.title}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{recommendation.reason}</p>
                      <div className="mt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() =>
                            beginCreateFromPurpose(
                              recommendation.category,
                              recommendation.reason,
                            )
                          }
                        >
                          <Target className="mr-2 h-4 w-4" />
                          Add to wishlist draft
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No purpose-buy suggestions right now"
                  description="Once the engine sees a meaningful gap or incomplete coverage, it will surface targeted purchase ideas here."
                  icon={Sparkles}
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Duplicate warnings and compatibility</CardTitle>
              <CardDescription>
                Active wishlist items are scored against your wardrobe so you can decide with
                context.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.wishlistItems.length ? (
                <div className="grid gap-4">
                  {data.wishlistItems.map((item) => {
                    const insight = insightByWishlistId.get(item.id);
                    return (
                      <div
                        key={item.id}
                        className="rounded-[1.25rem] border border-border/70 bg-background/80 p-5"
                      >
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge>{item.name}</Badge>
                              {item.category ? (
                                <Badge variant="outline">
                                  {item.category.replaceAll("_", " ")}
                                </Badge>
                              ) : null}
                              <Badge variant="outline">{item.priority.toLowerCase()} priority</Badge>
                              {item.latestFeedbackSignal ? (
                                <Badge variant="outline">
                                  {item.latestFeedbackSignal.replaceAll("_", " ").toLowerCase()}
                                </Badge>
                              ) : null}
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold">{item.name}</h3>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {item.brand || "Brand not set"}
                                {formatPrice(item.currentPrice)
                                  ? ` / ${formatPrice(item.currentPrice)}`
                                  : formatPrice(item.targetPrice)
                                    ? ` / target ${formatPrice(item.targetPrice)}`
                                    : ""}
                              </p>
                            </div>
                            {item.notes ? (
                              <p className="text-sm text-muted-foreground">{item.notes}</p>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => beginEdit(item)}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isFeedbackPending && pendingFeedbackId === item.id}
                              onClick={() => submitFeedback(item.id, RecommendationSignal.LIKE)}
                            >
                              <Heart className="mr-2 h-4 w-4" />
                              Useful
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isFeedbackPending && pendingFeedbackId === item.id}
                              onClick={() => submitFeedback(item.id, RecommendationSignal.DISMISSED)}
                            >
                              <ThumbsDown className="mr-2 h-4 w-4" />
                              Not for me
                            </Button>
                            <Button
                              type="button"
                              disabled={isFeedbackPending && pendingFeedbackId === item.id}
                              onClick={() => submitFeedback(item.id, RecommendationSignal.BOUGHT)}
                            >
                              <BadgeCheck className="mr-2 h-4 w-4" />
                              Bought
                            </Button>
                          </div>
                        </div>

                        {insight ? (
                          <div className="mt-5 grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
                            <div className="rounded-[1.25rem] border border-border/70 bg-background/70 p-4">
                              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                                Compatibility score
                              </p>
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <span className="text-3xl font-semibold">
                                  {insight.compatibility.score}
                                </span>
                                <Badge variant="outline">
                                  Creates {insight.compatibility.createsCombinations} combinations
                                </Badge>
                              </div>
                              {insight.duplicateWarning ? (
                                <div className="mt-4 rounded-[1rem] border border-amber-300/40 bg-amber-100/50 p-3 text-sm text-amber-950">
                                  <div className="flex items-start gap-2">
                                    <AlertTriangle className="mt-0.5 h-4 w-4" />
                                    <div>
                                      <p className="font-medium">
                                        {insight.duplicateWarning.level === "high"
                                          ? "Strong duplicate warning"
                                          : "Potential overlap"}
                                      </p>
                                      <p className="mt-1">{insight.duplicateWarning.reason}</p>
                                    </div>
                                  </div>
                                </div>
                              ) : null}
                            </div>
                            <RecommendationReasonsPanel
                              title="Why this could be worth buying"
                              reasons={insight.compatibility.reasons}
                            />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  title="No wishlist items yet"
                  description="Capture purchase candidates here and the engine will explain whether they fill a real gap or duplicate what you already own."
                  icon={ShoppingBag}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-2xl">
              {editingItemId ? "Edit wishlist item" : "Add wishlist item"}
            </CardTitle>
            <CardDescription>
              Save purchase candidates with enough context for duplicate and compatibility checks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form noValidate className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <input type="hidden" {...register("id")} />
              <div className="space-y-2">
                <Label htmlFor="wishlist-name">Name</Label>
                <Input id="wishlist-name" placeholder="Relaxed travel blazer" {...register("name")} />
                {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="wishlist-brand">Brand</Label>
                  <Input id="wishlist-brand" placeholder="Massimo Dutti" {...register("brand")} />
                  {errors.brand ? <p className="text-sm text-destructive">{errors.brand.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wishlist-category">Category</Label>
                  <Controller
                    name="category"
                    control={control}
                    render={({ field }) => (
                      <NativeSelect
                        id="wishlist-category"
                        value={field.value ?? ""}
                        onChange={(event) =>
                          field.onChange(
                            event.target.value ? (event.target.value as ClosetCategory) : null,
                          )
                        }
                      >
                        <option value="">Select category</option>
                        {categoryOptions.map((category) => (
                          <option key={category} value={category}>
                            {category.replaceAll("_", " ")}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                  />
                  {errors.category ? <p className="text-sm text-destructive">{errors.category.message}</p> : null}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="wishlist-target-price">Target price</Label>
                  <Input
                    id="wishlist-target-price"
                    inputMode="decimal"
                    placeholder="7999"
                    {...register("targetPrice")}
                  />
                  {errors.targetPrice ? (
                    <p className="text-sm text-destructive">{errors.targetPrice.message}</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wishlist-current-price">Current price</Label>
                  <Input
                    id="wishlist-current-price"
                    inputMode="decimal"
                    placeholder="6499"
                    {...register("currentPrice")}
                  />
                  {errors.currentPrice ? (
                    <p className="text-sm text-destructive">{errors.currentPrice.message}</p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="wishlist-url">Product URL</Label>
                <Input id="wishlist-url" placeholder="https://example.com/item" {...register("productUrl")} />
                {errors.productUrl ? (
                  <p className="text-sm text-destructive">{errors.productUrl.message}</p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="wishlist-priority">Priority</Label>
                  <NativeSelect id="wishlist-priority" {...register("priority")}>
                    {priorityOptions.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority.toLowerCase()}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wishlist-status">Status</Label>
                  <NativeSelect id="wishlist-status" {...register("status")}>
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.toLowerCase()}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="wishlist-notes">Notes</Label>
                <Textarea
                  id="wishlist-notes"
                  placeholder="Why this matters, where you would wear it, or what it should replace."
                  {...register("notes")}
                />
                {errors.notes ? <p className="text-sm text-destructive">{errors.notes.message}</p> : null}
              </div>

              {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
              {formMessage ? <p className="text-sm text-primary">{formMessage}</p> : null}

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <ShoppingBag className="mr-2 h-4 w-4" />}
                  {editingItemId ? "Save changes" : "Add to wishlist"}
                </Button>
                <Button type="button" variant="outline" onClick={clearForm} disabled={isSaving}>
                  Clear
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
