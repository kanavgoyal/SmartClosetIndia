import { TripStatus, TripType } from "@prisma/client";
import { z } from "zod";
import { packingOccasionOptions } from "@/features/packing/constants";

export const createTripSchema = z
  .object({
    title: z.string().trim().min(2, "Trip name must be at least 2 characters.").max(100, "Trip name is too long."),
    destination: z.string().trim().min(2, "Destination is required.").max(100, "Destination is too long."),
    startDate: z.string().min(1, "Start date is required."),
    endDate: z.string().min(1, "End date is required."),
    tripType: z.nativeEnum(TripType),
    occasionMix: z.array(z.enum(packingOccasionOptions)).min(1, "Choose at least one occasion."),
    notes: z.string().max(400, "Notes are too long.").optional().or(z.literal("")),
  })
  .superRefine((values, ctx) => {
    const startDate = new Date(values.startDate);
    const endDate = new Date(values.endDate);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Enter valid travel dates.",
      });
      return;
    }

    if (endDate < startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "End date must be on or after the start date.",
      });
    }
  });

export const updateTripPackingItemSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
  packed: z.boolean(),
  notes: z.string().max(300, "Notes are too long.").optional().or(z.literal("")),
});

export const addManualTripPackingItemSchema = z.object({
  tripId: z.string().min(1),
  name: z.string().trim().min(2, "Item name must be at least 2 characters.").max(120, "Item name is too long."),
  quantity: z.coerce.number().int().min(1).max(20),
  notes: z.string().max(300, "Notes are too long.").optional().or(z.literal("")),
});

export const deleteTripPackingItemSchema = z.object({
  itemId: z.string().min(1),
});

export const regenerateTripPackingSchema = z.object({
  tripId: z.string().min(1),
});

export const updateTripStatusSchema = z.object({
  tripId: z.string().min(1),
  status: z.nativeEnum(TripStatus),
});

export type CreateTripValues = z.infer<typeof createTripSchema>;
export type UpdateTripPackingItemValues = z.infer<typeof updateTripPackingItemSchema>;
export type AddManualTripPackingItemValues = z.infer<typeof addManualTripPackingItemSchema>;
export type DeleteTripPackingItemValues = z.infer<typeof deleteTripPackingItemSchema>;
export type RegenerateTripPackingValues = z.infer<typeof regenerateTripPackingSchema>;
export type UpdateTripStatusValues = z.infer<typeof updateTripStatusSchema>;

export function normalizeCreateTripValues(values: CreateTripValues) {
  return {
    title: values.title.trim(),
    destination: values.destination.trim(),
    startDate: new Date(values.startDate),
    endDate: new Date(values.endDate),
    tripType: values.tripType,
    occasionMix: values.occasionMix,
    notes: values.notes?.trim() || undefined,
  };
}
