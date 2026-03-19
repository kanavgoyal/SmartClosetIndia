"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ClosetZoneType } from "@prisma/client";
import { LoaderCircle, PencilLine, Plus } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  closetZoneFormSchema,
  type ClosetZoneFormValues,
} from "@/features/closet-zones/schemas";
import { closetZoneTypeOptions } from "@/features/wardrobe/constants";

const defaultValues: ClosetZoneFormValues = {
  name: "",
  type: ClosetZoneType.OTHER,
  description: "",
};

type ZoneEditorFormProps = {
  initialValues?: ClosetZoneFormValues;
  submitLabel?: string;
  submittingLabel?: string;
  onSubmit: (values: ClosetZoneFormValues) => Promise<void> | void;
  onCancel?: () => void;
  isSaving?: boolean;
};

export function ZoneEditorForm({
  initialValues,
  submitLabel = "Save zone",
  submittingLabel = "Saving",
  onSubmit,
  onCancel,
  isSaving = false,
}: ZoneEditorFormProps) {
  const form = useForm<ClosetZoneFormValues>({
    resolver: zodResolver(closetZoneFormSchema),
    defaultValues: initialValues ?? defaultValues,
  });

  useEffect(() => {
    form.reset(initialValues ?? defaultValues);
  }, [form, initialValues]);

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit(values);
  });

  return (
    <form noValidate className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <Label htmlFor="closet-zone-name">Zone name</Label>
        <Input
          id="closet-zone-name"
          placeholder="Daily rail"
          {...form.register("name")}
        />
        {form.formState.errors.name ? (
          <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="closet-zone-type">Zone type</Label>
        <NativeSelect id="closet-zone-type" {...form.register("type")}>
          {closetZoneTypeOptions.map((option) => (
            <option key={option} value={option}>
              {option.replaceAll("_", " ")}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="space-y-2">
        <Label htmlFor="closet-zone-description">Description</Label>
        <Textarea
          id="closet-zone-description"
          rows={3}
          placeholder="What belongs here, how often you reach for it, or any storage notes."
          {...form.register("description")}
        />
        {form.formState.errors.description ? (
          <p className="text-sm text-destructive">{form.formState.errors.description.message}</p>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
          ) : initialValues?.id ? (
            <PencilLine className="mr-2 h-4 w-4" />
          ) : (
            <Plus className="mr-2 h-4 w-4" />
          )}
          {isSaving ? submittingLabel : submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
