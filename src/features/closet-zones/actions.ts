"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { errorResult, successResult, type ActionResult } from "@/lib/actions";
import { requireCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import {
  closetZoneFormSchema,
  deleteClosetZoneSchema,
  normalizeClosetZoneFormValues,
  type ClosetZoneFormValues,
  type DeleteClosetZoneValues,
} from "@/features/closet-zones/schemas";

const closetRoute = "/dashboard/closet";

function revalidateClosetZonePaths(zoneId?: string) {
  revalidatePath(closetRoute);

  if (zoneId) {
    revalidatePath(`${closetRoute}/zones/${zoneId}`);
  }
}

function mapUniqueConstraintError(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return errorResult("A closet zone with this name already exists.", {
      name: ["A closet zone with this name already exists."],
    });
  }

  return null;
}

export async function saveClosetZoneAction(
  values: ClosetZoneFormValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = closetZoneFormSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const normalized = normalizeClosetZoneFormValues(parsed.data);

  try {
    if (normalized.id) {
      const existingZone = await db.closetZone.findFirst({
        where: {
          id: normalized.id,
          userId: user.id,
        },
        select: {
          id: true,
        },
      });

      if (!existingZone) {
        return errorResult("This closet zone could not be found.");
      }

      await db.closetZone.update({
        where: {
          id: normalized.id,
        },
        data: {
          name: normalized.name,
          type: normalized.type,
          description: normalized.description ?? null,
        },
      });

      revalidateClosetZonePaths(normalized.id);
      return successResult("Closet zone updated.");
    }

    const sortOrderAggregate = await db.closetZone.aggregate({
      where: {
        userId: user.id,
      },
      _max: {
        sortOrder: true,
      },
    });

    const createdZone = await db.closetZone.create({
      data: {
        userId: user.id,
        name: normalized.name,
        type: normalized.type,
        description: normalized.description ?? null,
        sortOrder: (sortOrderAggregate._max.sortOrder ?? -1) + 1,
      },
    });

    revalidateClosetZonePaths(createdZone.id);
    return successResult("Closet zone created.");
  } catch (error) {
    const uniqueConstraintError = mapUniqueConstraintError(error);
    if (uniqueConstraintError) {
      return uniqueConstraintError;
    }

    return errorResult(error instanceof Error ? error.message : "Closet zone could not be saved.");
  }
}

export async function deleteClosetZoneAction(
  values: DeleteClosetZoneValues,
): Promise<ActionResult> {
  const user = await requireCurrentUser();
  const parsed = deleteClosetZoneSchema.safeParse(values);

  if (!parsed.success) {
    return errorResult("Please correct the highlighted fields.", parsed.error.flatten().fieldErrors);
  }

  const zone = await db.closetZone.findFirst({
    where: {
      id: parsed.data.zoneId,
      userId: user.id,
    },
    select: {
      id: true,
      isDefault: true,
      _count: {
        select: {
          items: true,
        },
      },
    },
  });

  if (!zone) {
    return errorResult("This closet zone could not be found.");
  }

  if (zone.isDefault) {
    return errorResult("Default closet zones cannot be deleted.");
  }

  if (zone._count.items > 0) {
    return errorResult("Move assigned items out of this zone before deleting it.", {
      zoneId: ["Move assigned items out of this zone before deleting it."],
    });
  }

  await db.closetZone.delete({
    where: {
      id: zone.id,
    },
  });

  revalidateClosetZonePaths(zone.id);
  return successResult("Closet zone deleted.");
}
