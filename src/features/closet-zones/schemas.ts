import { ClosetZoneType } from "@prisma/client";
import { z } from "zod";

export const closetZoneFormSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Zone name must be at least 2 characters.").max(80, "Zone name is too long."),
  type: z.nativeEnum(ClosetZoneType),
  description: z.string().trim().max(240, "Description is too long.").optional().or(z.literal("")),
});

export const deleteClosetZoneSchema = z.object({
  zoneId: z.string().min(1, "Zone ID is required."),
});

export type ClosetZoneFormValues = z.infer<typeof closetZoneFormSchema>;
export type DeleteClosetZoneValues = z.infer<typeof deleteClosetZoneSchema>;

export function normalizeClosetZoneFormValues(values: ClosetZoneFormValues) {
  return {
    ...values,
    name: values.name.trim(),
    description: values.description?.trim() || undefined,
  };
}
