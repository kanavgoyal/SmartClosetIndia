"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClosetCategory } from "@prisma/client";
import { Camera, Eye, LoaderCircle, Search, Shirt, Sparkles, Wand2 } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { evaluateLookAction } from "@/features/outfit-review/actions";
import {
  lookReviewFormSchema,
  validateLookPhotoFile,
  type LookReviewFormValues,
} from "@/features/outfit-review/schemas";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import type {
  LookPhotoMetadata,
  LookReviewResult,
  LookReviewSavedOutfit,
  LookReviewWardrobeItem,
} from "@/features/outfit-review/types";
import { clothingCategoryOptions, occasionOptions } from "@/features/wardrobe/constants";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/states/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";

type LookReviewExperienceProps = {
  wardrobeItems: LookReviewWardrobeItem[];
  savedOutfits: LookReviewSavedOutfit[];
  aiImageAnalysisConsent: boolean;
  initialOutfitId?: string | null;
};

const defaultValues: LookReviewFormValues = {
  occasion: "",
  itemIds: [],
};

function categoryLabel(category: ClosetCategory) {
  return category.replaceAll("_", " ");
}

function scoreTone(score: number) {
  if (score >= 80) {
    return "Strong";
  }

  if (score >= 62) {
    return "Balanced";
  }

  return "Needs refinement";
}

export function LookReviewExperience({
  wardrobeItems,
  savedOutfits,
  aiImageAnalysisConsent,
  initialOutfitId = null,
}: LookReviewExperienceProps) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<ClosetCategory | "ALL">("ALL");
  const [selectedOutfitId, setSelectedOutfitId] = useState(initialOutfitId ?? "");
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoMetadata, setPhotoMetadata] = useState<LookPhotoMetadata | undefined>(undefined);
  const [evaluation, setEvaluation] = useState<LookReviewResult | null>(null);
  const [isEvaluating, startEvaluationTransition] = useTransition();

  const form = useForm<LookReviewFormValues>({
    resolver: zodResolver(lookReviewFormSchema),
    defaultValues,
  });

  const selectedItemIds = form.watch("itemIds");
  const selectedItems = useMemo(
    () => wardrobeItems.filter((item) => selectedItemIds.includes(item.id)),
    [selectedItemIds, wardrobeItems],
  );

  const filteredItems = useMemo(() => {
    return wardrobeItems.filter((item) => {
      if (activeCategory !== "ALL" && item.category !== activeCategory) {
        return false;
      }

      if (!search.trim()) {
        return true;
      }

      const query = search.trim().toLowerCase();
      return [item.name, item.brand, item.primaryColor, item.pattern, item.category]
        .filter(Boolean)
        .some((value) => value!.toString().toLowerCase().includes(query));
    });
  }, [activeCategory, search, wardrobeItems]);

  useEffect(() => {
    if (!selectedOutfitId) {
      return;
    }

    const outfit = savedOutfits.find((entry) => entry.id === selectedOutfitId);

    if (!outfit) {
      return;
    }

    form.setValue("itemIds", outfit.itemIds, {
      shouldDirty: true,
      shouldValidate: true,
    });

    if (outfit.occasion && occasionOptions.includes(outfit.occasion as (typeof occasionOptions)[number])) {
      form.setValue("occasion", outfit.occasion as LookReviewFormValues["occasion"]);
    }
  }, [form, savedOutfits, selectedOutfitId]);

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

  function resetPhoto() {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }

    setPhotoPreviewUrl(null);
    setPhotoMetadata(undefined);
  }

  async function handlePhotoSelection(file: File) {
    const validationError = validateLookPhotoFile(file);

    if (validationError) {
      notify.error("Photo rejected", validationError);
      return;
    }

    resetPhoto();

    setPhotoPreviewUrl(URL.createObjectURL(file));
    setPhotoMetadata({
      filename: file.name,
      mimeType: file.type as LookPhotoMetadata["mimeType"],
      sizeBytes: file.size,
    });
  }

  const onSubmit = form.handleSubmit((values) => {
    startEvaluationTransition(async () => {
      const result = await evaluateLookAction({
        ...values,
        photoMetadata,
      });

      if (!result.success) {
        if (result.fieldErrors) {
          Object.entries(result.fieldErrors).forEach(([field, messages]) => {
            if (!messages?.length) {
              return;
            }

            form.setError(field as keyof LookReviewFormValues, {
              type: "server",
              message: messages[0],
            });
          });
        }

        notify.error("Look review failed", result.message);
        return;
      }

      setEvaluation(result.evaluation);
      notify.success("Look review ready", result.message);
    });
  });

  if (!wardrobeItems.length) {
    return (
      <EmptyState
        title="No wardrobe items to review yet"
        description="Add a few clothing items first, then come back to evaluate outfit combinations."
        icon={Shirt}
      />
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
      <Card>
        <CardHeader className="space-y-3">
          <Badge>Does This Look Good?</Badge>
          <div>
            <CardTitle className="text-2xl">Evaluate an outfit combination</CardTitle>
            <CardDescription className="mt-2 max-w-2xl">
              Rules-first guidance based on your selected wardrobe items. Photo input is optional and only used when image-analysis consent is enabled.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <form noValidate className="space-y-6" onSubmit={onSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="look-review-outfit">Start from a saved outfit</Label>
                <NativeSelect
                  id="look-review-outfit"
                  value={selectedOutfitId}
                  onChange={(event) => setSelectedOutfitId(event.target.value)}
                >
                  <option value="">Custom selection</option>
                  {savedOutfits.map((outfit) => (
                    <option key={outfit.id} value={outfit.id}>
                      {outfit.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="space-y-2">
                <Label htmlFor="look-review-occasion">Target occasion</Label>
                <NativeSelect id="look-review-occasion" {...form.register("occasion")}>
                  <option value="">Optional occasion</option>
                  {occasionOptions.map((occasion) => (
                    <option key={occasion} value={occasion}>
                      {occasion}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-border/70 bg-secondary/25 p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1">
                  <p className="font-medium">Item selection</p>
                  <p className="text-sm text-muted-foreground">
                    Pick the pieces you want reviewed. The guidance stays grounded in your actual wardrobe data.
                  </p>
                </div>
                <div className="relative min-w-[220px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search wardrobe items"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={activeCategory === "ALL" ? "default" : "outline"}
                  onClick={() => setActiveCategory("ALL")}
                >
                  All categories
                </Button>
                {clothingCategoryOptions.map((category) => (
                  <Button
                    key={category}
                    type="button"
                    size="sm"
                    variant={activeCategory === category ? "default" : "outline"}
                    onClick={() => setActiveCategory(category)}
                  >
                    {categoryLabel(category)}
                  </Button>
                ))}
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {filteredItems.length ? (
                  filteredItems.map((item) => {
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
                            <Badge variant="outline">{item.status.replaceAll("_", " ")}</Badge>
                            {item.favorite ? <Badge>Favorite</Badge> : null}
                          </div>
                          <p className="truncate font-medium">{item.name}</p>
                          <p className="truncate text-sm text-muted-foreground">
                            {[item.brand, item.primaryColor, item.pattern].filter(Boolean).join(" / ") ||
                              "Wardrobe item"}
                          </p>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="rounded-[1.25rem] border border-dashed border-border/70 bg-background/70 p-6 text-sm text-muted-foreground md:col-span-2">
                    No wardrobe items match the current filters.
                  </div>
                )}
              </div>

              {form.formState.errors.itemIds ? (
                <p className="mt-3 text-sm text-destructive">{form.formState.errors.itemIds.message}</p>
              ) : null}
            </div>

            <div className="rounded-[1.5rem] border border-border/70 bg-background/80 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-medium">Optional look photo</p>
                  <p className="text-sm text-muted-foreground">
                    Attach a preview photo if you want this flow to be ready for future visual analysis.
                  </p>
                </div>
                <Badge variant={aiImageAnalysisConsent ? "default" : "outline"}>
                  {aiImageAnalysisConsent ? "Image consent enabled" : "Image consent off"}
                </Badge>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <Label
                  htmlFor="look-review-photo"
                  className="inline-flex cursor-pointer items-center rounded-xl border border-border/70 bg-secondary/40 px-4 py-2 text-sm font-medium"
                >
                  <Camera className="mr-2 h-4 w-4" />
                  Choose photo
                </Label>
                <input
                  id="look-review-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];

                    if (!file) {
                      return;
                    }

                    void handlePhotoSelection(file);
                  }}
                />
                {photoMetadata ? (
                  <Button type="button" variant="outline" onClick={resetPhoto}>
                    Remove photo
                  </Button>
                ) : null}
              </div>

              {!aiImageAnalysisConsent ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Photo analysis stays off until you enable AI/image-analysis consent in settings. You can still attach a photo preview for your own reference.
                </p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  Consent is enabled. In this MVP, visual photo analysis is provider-ready but still runs in a safe mock mode.
                </p>
              )}

              {photoPreviewUrl ? (
                <div className="mt-4 overflow-hidden rounded-[1.25rem] border border-border/70">
                  <div className="relative aspect-[4/3] bg-secondary/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoPreviewUrl} alt="Look photo preview" className="h-full w-full object-cover" />
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={isEvaluating}>
                {isEvaluating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                Evaluate this look
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card className="overflow-hidden border-primary/20">
          <CardHeader className="bg-[radial-gradient(circle_at_top_left,_rgba(203,213,225,0.42),_transparent_50%),linear-gradient(180deg,rgba(255,255,255,0.92),rgba(255,255,255,0.68))]">
            <Badge>Review output</Badge>
            <div className="pt-2">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Eye className="h-5 w-5 text-primary" />
                Constructive outfit guidance
              </CardTitle>
              <CardDescription className="mt-2">
                The feedback stays focused on outfit composition and practical refinement, not body judgment.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 pt-6">
            {evaluation ? (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    ["Style coherence", evaluation.styleCoherenceScore],
                    ["Color harmony", evaluation.colorHarmonyScore],
                    ["Occasion fit", evaluation.occasionSuitabilityScore],
                  ].map(([label, score]) => (
                    <div key={label} className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
                      <p className="text-sm text-muted-foreground">{label}</p>
                      <p className="mt-3 text-3xl font-semibold tracking-tight">{score}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{scoreTone(Number(score))}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Summary</p>
                  <p className="mt-3 font-medium">{evaluation.summary}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Occasion suitability: {evaluation.occasionSuitabilityLabel}
                  </p>
                </div>

                <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Suggestions</p>
                  <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                    {evaluation.improvementSuggestions.length ? (
                      evaluation.improvementSuggestions.map((suggestion) => (
                        <li key={suggestion}>{suggestion}</li>
                      ))
                    ) : (
                      <li>This combination already has a clear, balanced foundation.</li>
                    )}
                  </ul>
                </div>

                {evaluation.photoNote ? (
                  <div className="rounded-[1.25rem] border border-border/70 bg-secondary/30 p-4 text-sm text-muted-foreground">
                    {evaluation.photoNote}
                  </div>
                ) : null}

                <div className="rounded-[1.25rem] border border-border/70 bg-background/80 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Selected pieces</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedItems.map((item) => (
                      <Badge key={item.id} variant="outline">
                        {item.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <EmptyState
                title="Ready for a look review"
                description="Choose at least two wardrobe items, then run the evaluator to see style, color, and occasion guidance."
                icon={Sparkles}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
