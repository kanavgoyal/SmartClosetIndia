import { ClothingItemStatus, LaundryBatchStatus, LaundryServiceType } from "@prisma/client";
import { z } from "zod";

export const createLaundryBatchSchema = z
  .object({
    name: z.string().max(80, "Batch name is too long.").optional().or(z.literal("")),
    serviceType: z.nativeEnum(LaundryServiceType),
    vendorName: z.string().max(80, "Vendor name is too long.").optional().or(z.literal("")),
    sentAt: z.string().min(1, "Sent date is required."),
    expectedReturnAt: z.string().optional().or(z.literal("")),
    notes: z.string().max(400, "Notes are too long.").optional().or(z.literal("")),
    itemIds: z.array(z.string().min(1)).min(1, "Select at least one wardrobe item."),
  })
  .superRefine((values, ctx) => {
    if (!values.expectedReturnAt) {
      return;
    }

    const sentAt = new Date(values.sentAt);
    const expectedReturnAt = new Date(values.expectedReturnAt);

    if (Number.isNaN(sentAt.getTime()) || Number.isNaN(expectedReturnAt.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedReturnAt"],
        message: "Enter a valid return date.",
      });
      return;
    }

    if (expectedReturnAt < sentAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedReturnAt"],
        message: "Expected return date must be on or after the sent date.",
      });
    }
  });

export type CreateLaundryBatchValues = z.infer<typeof createLaundryBatchSchema>;

export function normalizeCreateLaundryBatchValues(values: CreateLaundryBatchValues) {
  return {
    name: values.name || undefined,
    serviceType: values.serviceType,
    vendorName: values.vendorName || undefined,
    sentAt: new Date(values.sentAt),
    expectedReturnAt: values.expectedReturnAt ? new Date(values.expectedReturnAt) : undefined,
    notes: values.notes || undefined,
    itemIds: values.itemIds,
  };
}

export const updateLaundryBatchStatusSchema = z.object({
  batchId: z.string().min(1),
  status: z.nativeEnum(LaundryBatchStatus),
  expectedReturnAt: z.string().optional().or(z.literal("")),
  notes: z.string().max(400, "Notes are too long.").optional().or(z.literal("")),
});

export type UpdateLaundryBatchStatusValues = z.infer<typeof updateLaundryBatchStatusSchema>;

export function normalizeUpdateLaundryBatchStatusValues(values: UpdateLaundryBatchStatusValues) {
  return {
    batchId: values.batchId,
    status: values.status,
    expectedReturnAt: values.expectedReturnAt ? new Date(values.expectedReturnAt) : undefined,
    notes: values.notes || undefined,
  };
}

export const markLaundryBatchReturnedSchema = z.object({
  batchId: z.string().min(1),
  actualReturnAt: z.string().min(1, "Return date is required."),
  returnItemStatus: z.nativeEnum(ClothingItemStatus).default(ClothingItemStatus.AVAILABLE),
  notes: z.string().max(400, "Notes are too long.").optional().or(z.literal("")),
});

export type MarkLaundryBatchReturnedValues = z.infer<typeof markLaundryBatchReturnedSchema>;

export function normalizeMarkLaundryBatchReturnedValues(values: MarkLaundryBatchReturnedValues) {
  return {
    batchId: values.batchId,
    actualReturnAt: new Date(values.actualReturnAt),
    returnItemStatus: values.returnItemStatus,
    notes: values.notes || undefined,
  };
}
