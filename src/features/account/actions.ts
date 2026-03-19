"use server";

import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  accountDeletionRequestSchema,
  type AccountDeletionRequestValues,
} from "@/features/account/schemas";

export async function requestAccountDeletionAction(
  values: AccountDeletionRequestValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = accountDeletionRequestSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please confirm the deletion request correctly.", parsed.error.flatten().fieldErrors);
  }

  await db.accountDeletionRequest.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      reason: parsed.data.reason || null,
    },
    update: {
      status: "PENDING",
      reason: parsed.data.reason || null,
      requestedAt: new Date(),
      cancelledAt: null,
    },
  });

  revalidatePath("/dashboard/settings");
  return successResult("Account deletion request submitted. No data has been deleted automatically.");
}

export async function cancelAccountDeletionRequestAction(): Promise<ActionResult> {
  const user = await requireCurrentUser();

  const existing = await db.accountDeletionRequest.findUnique({
    where: { userId: user.id },
    select: { id: true, status: true },
  });

  if (!existing || existing.status !== "PENDING") {
    return errorResult("There is no active deletion request to cancel.");
  }

  await db.accountDeletionRequest.update({
    where: { id: existing.id },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
    },
  });

  revalidatePath("/dashboard/settings");
  return successResult("Account deletion request cancelled.");
}
