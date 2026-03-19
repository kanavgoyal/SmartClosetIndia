"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/actions";
import { errorResult, successResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import {
  completeLaundryBatch,
  createLaundryBatch,
  updateLaundryBatchStatus,
} from "@/features/laundry/service";
import {
  createLaundryBatchSchema,
  markLaundryBatchReturnedSchema,
  normalizeCreateLaundryBatchValues,
  normalizeMarkLaundryBatchReturnedValues,
  normalizeUpdateLaundryBatchStatusValues,
  updateLaundryBatchStatusSchema,
  type CreateLaundryBatchValues,
  type MarkLaundryBatchReturnedValues,
  type UpdateLaundryBatchStatusValues,
} from "@/features/laundry/schemas";

const laundryRoute = "/dashboard/laundry";

function revalidateLaundryPaths(batchId?: string) {
  revalidatePath(laundryRoute);

  if (batchId) {
    revalidatePath(`${laundryRoute}/${batchId}`);
  }
}

export async function createLaundryBatchAction(
  values: CreateLaundryBatchValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = createLaundryBatchSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  try {
    await createLaundryBatch({
      userId: user.id,
      ...normalizeCreateLaundryBatchValues(parsed.data),
    });
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Laundry batch could not be created.");
  }

  revalidateLaundryPaths();
  revalidatePath("/dashboard/closet");
  return successResult("Laundry batch created.");
}

export async function updateLaundryBatchStatusAction(
  values: UpdateLaundryBatchStatusValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = updateLaundryBatchStatusSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeUpdateLaundryBatchStatusValues(parsed.data);

  try {
    await updateLaundryBatchStatus({
      userId: user.id,
      ...normalized,
    });
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Laundry batch status could not be updated.");
  }

  revalidateLaundryPaths(normalized.batchId);
  return successResult("Laundry batch updated.");
}

export async function markLaundryBatchReturnedAction(
  values: MarkLaundryBatchReturnedValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = markLaundryBatchReturnedSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeMarkLaundryBatchReturnedValues(parsed.data);

  try {
    await completeLaundryBatch({
      userId: user.id,
      ...normalized,
    });
  } catch (error) {
    return errorResult(error instanceof Error ? error.message : "Laundry batch could not be marked as returned.");
  }

  revalidateLaundryPaths(normalized.batchId);
  revalidatePath("/dashboard/closet");
  return successResult("Laundry batch marked as returned.");
}
