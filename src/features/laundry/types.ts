import type { ClothingItemStatus, LaundryBatchStatus, LaundryServiceType } from "@prisma/client";

export type CreateLaundryBatchInput = {
  userId: string;
  itemIds: string[];
  serviceType: LaundryServiceType;
  name?: string;
  vendorName?: string;
  sentAt?: Date;
  expectedReturnAt?: Date;
  notes?: string;
};

export type UpdateLaundryBatchStatusInput = {
  userId: string;
  batchId: string;
  status: LaundryBatchStatus;
  expectedReturnAt?: Date | null;
  notes?: string;
};

export type CompleteLaundryBatchInput = {
  userId: string;
  batchId: string;
  actualReturnAt?: Date;
  returnItemStatus?: ClothingItemStatus;
  notes?: string;
};

export type CancelLaundryBatchInput = {
  userId: string;
  batchId: string;
  notes?: string;
};
