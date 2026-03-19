"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, PencilLine, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { ClothingImageUploader } from "@/components/wardrobe/clothing-image-uploader";
import { ClothingTagSuggestions } from "@/components/wardrobe/clothing-tag-suggestions";
import { saveClothingItemAction } from "@/features/wardrobe/actions";
import {
  clothingCategoryOptions,
  clothingStatusOptions,
  closetZoneTypeOptions,
  fitOptions,
  occasionOptions,
  seasonOptions,
} from "@/features/wardrobe/constants";
import { getClothingItemStatusLabel } from "@/features/wardrobe/status";
import {
  clothingItemFormSchema,
  type ClothingItemFormValues,
} from "@/features/wardrobe/schemas";
import type { ClothingTagSuggestion } from "@/features/wardrobe/tagging";
import type { ClosetZoneOption, EditableClothingItem } from "@/features/wardrobe/types";
import type { UploadedWardrobeImage } from "@/features/wardrobe/upload";
import { notify } from "@/lib/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type ClothingItemFormProps = {
  zones: ClosetZoneOption[];
  item?: EditableClothingItem | null;
  onSaved?: () => void;
};

function getDefaultValues(item?: EditableClothingItem | null): ClothingItemFormValues {
  return {
    id: item?.id,
    name: item?.name ?? "",
    category: (item?.category as ClothingItemFormValues["category"]) ?? "OTHER",
    subcategory: item?.subcategory ?? "",
    brand: item?.brand ?? "",
    color: item?.primaryColor ?? "",
    pattern: item?.attributes?.pattern ?? "",
    fabric: item?.attributes?.material ?? "",
    size: item?.sizeLabel ?? "",
    fit: (item?.fitLabel as ClothingItemFormValues["fit"]) ?? "",
    occasion: (item?.occasionTags[0] as ClothingItemFormValues["occasion"]) ?? "",
    season: (item?.seasonTags[0] as ClothingItemFormValues["season"]) ?? "",
    notes: item?.notes ?? "",
    careNotes: item?.attributes?.careNotes ?? "",
    price:
      item?.purchasePrice == null ? undefined : Number(item.purchasePrice),
    purchaseDate: item?.purchaseDate
      ? new Date(item.purchaseDate).toISOString().slice(0, 10)
      : "",
    status: (item?.status as ClothingItemFormValues["status"]) ?? "AVAILABLE",
    zoneId: item?.zoneId ?? "",
    zoneName: "",
    zoneType: item?.zone?.type as ClothingItemFormValues["zoneType"],
    images: item?.images ?? [],
  };
}

function normalizePrimaryImage(images: UploadedWardrobeImage[]) {
  const primaryIndex = images.findIndex((image) => image.isPrimary);
  const fallbackIndex = primaryIndex >= 0 ? primaryIndex : 0;

  return images.map((image, index) => ({
    ...image,
    isPrimary: index === fallbackIndex,
  }));
}

async function deleteUploadedImage(storageKey?: string) {
  if (!storageKey) {
    return;
  }

  const response = await fetch("/api/uploads/wardrobe", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ storageKey }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? "Image deletion failed.");
  }
}

export function ClothingItemForm({ zones, item, onSaved }: ClothingItemFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<ClothingTagSuggestion | null>(null);
  const defaultValues = useMemo(() => getDefaultValues(item), [item]);
  const initialStorageKeys = useMemo(
    () => new Set((item?.images ?? []).map((image) => image.storageKey).filter(Boolean)),
    [item],
  );
  const [images, setImages] = useState<UploadedWardrobeImage[]>(defaultValues.images);
  const [pendingDeletionKeys, setPendingDeletionKeys] = useState<string[]>([]);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ClothingItemFormValues>({
    resolver: zodResolver(clothingItemFormSchema),
    defaultValues,
  });

  useEffect(() => {
    register("images");
  }, [register]);

  useEffect(() => {
    reset(defaultValues);
    setImages(defaultValues.images);
    setPendingDeletionKeys([]);
    setFormError(null);
    setFormMessage(null);
    setSuggestion(null);
    setSuggestionError(null);
  }, [defaultValues, reset]);

  const selectedZoneId = watch("zoneId");
  const useNewZone = !selectedZoneId;

  const onSubmit = (values: ClothingItemFormValues) => {
    setFormError(null);
    setFormMessage(null);

    startTransition(async () => {
      const result = await saveClothingItemAction(values);

      if (!result.success) {
        setFormError(result.message);
        Object.entries(result.fieldErrors ?? {}).forEach(([field, messages]) => {
          if (!messages?.length) {
            return;
          }

          setError(field as keyof ClothingItemFormValues, {
            type: "server",
            message: messages[0],
          });
        });
        notify.error("Item could not be saved", result.message);
        return;
      }

      setFormMessage(result.message);
      notify.success("Wardrobe updated", result.message);
      if (pendingDeletionKeys.length) {
        try {
          await Promise.all(pendingDeletionKeys.map((storageKey) => deleteUploadedImage(storageKey)));
          setPendingDeletionKeys([]);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Removed image cleanup failed.";
          notify.error("Image cleanup incomplete", message);
        }
      }
      router.refresh();
      onSaved?.();
    });
  };

  const handleImagesChange = (nextImages: UploadedWardrobeImage[]) => {
    const normalizedImages = normalizePrimaryImage(nextImages);
    setImages(normalizedImages);
    setValue("images", normalizedImages, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleRemoveImage = async (image: UploadedWardrobeImage) => {
    handleImagesChange(images.filter((entry) => entry.url !== image.url));
    setSuggestion(null);
    setSuggestionError(null);

    if (!image.storageKey) {
      return;
    }

    if (initialStorageKeys.has(image.storageKey)) {
      setPendingDeletionKeys((current) =>
        current.includes(image.storageKey as string) ? current : [...current, image.storageKey as string],
      );
      return;
    }

    try {
      await deleteUploadedImage(image.storageKey);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Image deletion failed.";
      notify.error("Image deletion failed", message);
    }
  };

  const fetchTagSuggestion = async (image: UploadedWardrobeImage) => {
    setIsSuggesting(true);
    setSuggestionError(null);

    try {
      const response = await fetch("/api/tagging/clothing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image }),
      });

      const body = (await response.json().catch(() => null)) as
        | { suggestion?: ClothingTagSuggestion; message?: string }
        | null;

      if (!response.ok || !body?.suggestion) {
        throw new Error(body?.message ?? "Suggestion request failed.");
      }

      setSuggestion(body.suggestion);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Suggestion request failed.";
      setSuggestionError(message);
      notify.error("Suggestions unavailable", message);
    } finally {
      setIsSuggesting(false);
    }
  };

  const applySuggestion = (nextSuggestion: ClothingTagSuggestion) => {
    if (nextSuggestion.category) {
      setValue("category", nextSuggestion.category, { shouldDirty: true });
    }

    if (nextSuggestion.color) {
      setValue("color", nextSuggestion.color, { shouldDirty: true });
    }

    if (nextSuggestion.pattern) {
      setValue("pattern", nextSuggestion.pattern, { shouldDirty: true });
    }

    if (nextSuggestion.season) {
      setValue("season", nextSuggestion.season, { shouldDirty: true });
    }

    if (nextSuggestion.occasion) {
      setValue("occasion", nextSuggestion.occasion, { shouldDirty: true });
    }

    notify.success("Suggestions applied", "Review and edit the fields before saving.");
  };

  return (
    <Card className="sticky top-24">
      <CardHeader>
        <Badge>{item ? "Edit item" : "Add item"}</Badge>
        <CardTitle className="mt-3 flex items-center gap-2 text-2xl">
          {item ? <PencilLine className="h-5 w-5 text-primary" /> : <Plus className="h-5 w-5 text-primary" />}
          {item ? "Edit clothing item" : "Add clothing item"}
        </CardTitle>
        <CardDescription>
          Capture structured wardrobe metadata so packing, outfit, and recommendation logic have reliable inputs.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <input type="hidden" {...register("id")} />
          <div className="space-y-3">
            <Label>Images</Label>
            <ClothingImageUploader
              images={images}
              disabled={isPending}
              onChange={handleImagesChange}
              onRemoveImage={handleRemoveImage}
              onUploadComplete={fetchTagSuggestion}
            />
            {errors.images ? <p className="text-sm text-destructive">{errors.images.message}</p> : null}
            {suggestionError && !suggestion ? (
              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {suggestionError}
              </div>
            ) : null}
          </div>
          {suggestion ? (
            <ClothingTagSuggestions
              suggestion={suggestion}
              isLoading={isSuggesting}
              error={suggestionError}
              onApply={applySuggestion}
              onDismiss={() => {
                setSuggestion(null);
                setSuggestionError(null);
              }}
            />
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="name">Item name</Label>
              <Input id="name" placeholder="Stone Oxford Shirt" {...register("name")} />
              {errors.name ? <p className="text-sm text-destructive">{errors.name.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <NativeSelect
                id="category"
                {...register("category")}
              >
                {clothingCategoryOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.replaceAll("_", " ")}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subcategory">Subcategory</Label>
              <Input id="subcategory" placeholder="Oxford shirt" {...register("subcategory")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="brand">Brand</Label>
              <Input id="brand" placeholder="Uniqlo" {...register("brand")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Input id="color" placeholder="Stone" {...register("color")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pattern">Pattern</Label>
              <Input id="pattern" placeholder="Solid" {...register("pattern")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fabric">Fabric</Label>
              <Input id="fabric" placeholder="Cotton" {...register("fabric")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="size">Size</Label>
              <Input id="size" placeholder="M / 32 / 9" {...register("size")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fit">Fit</Label>
              <NativeSelect
                id="fit"
                {...register("fit")}
              >
                <option value="">Select fit</option>
                {fitOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="occasion">Occasion</Label>
              <NativeSelect
                id="occasion"
                {...register("occasion")}
              >
                <option value="">Select occasion</option>
                {occasionOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="season">Season</Label>
              <NativeSelect
                id="season"
                {...register("season")}
              >
                <option value="">Select season</option>
                {seasonOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Availability status</Label>
              <NativeSelect
                id="status"
                {...register("status")}
              >
                {clothingStatusOptions.map((option) => (
                  <option key={option} value={option}>
                    {getClothingItemStatusLabel(option)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-2">
              <Label htmlFor="zoneId">Closet zone</Label>
              <NativeSelect
                id="zoneId"
                {...register("zoneId")}
              >
                <option value="">Create a new zone</option>
                {zones.map((zone) => (
                  <option key={zone.id} value={zone.id}>
                    {zone.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {useNewZone ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="zoneName">New closet zone</Label>
                  <Input id="zoneName" placeholder="Everyday Rail" {...register("zoneName")} />
                  {errors.zoneName ? (
                    <p className="text-sm text-destructive">{errors.zoneName.message}</p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zoneType">Zone type</Label>
                  <NativeSelect
                    id="zoneType"
                    {...register("zoneType")}
                  >
                    {closetZoneTypeOptions.map((option) => (
                      <option key={option} value={option}>
                        {option.replaceAll("_", " ")}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="price">Price</Label>
              <Input id="price" type="number" step="0.01" placeholder="2499" {...register("price")} />
              {errors.price ? <p className="text-sm text-destructive">{errors.price.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchaseDate">Purchase date</Label>
              <Input id="purchaseDate" type="date" {...register("purchaseDate")} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea id="notes" placeholder="Why this works, styling notes, rotation notes..." {...register("notes")} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="careNotes">Care notes</Label>
              <Textarea id="careNotes" placeholder="Dry clean only, steam low, cold wash..." {...register("careNotes")} />
            </div>
          </div>

          {formError ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {formError}
            </div>
          ) : null}
          {formMessage ? (
            <div className="rounded-2xl border border-success/20 bg-success/10 px-4 py-3 text-sm text-success">
              {formMessage}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {isDirty ? "Unsaved changes" : item ? "Editing saved item" : "Ready to add a new item"}
            </p>
            <Button type="submit" disabled={isPending}>
              {isPending ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
              {item ? "Save item" : "Add item"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
