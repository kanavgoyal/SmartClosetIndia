import packageJson from "../../../package.json";
import nextPackageJson from "../../../node_modules/next/package.json";
import { db } from "@/lib/db";

export async function getSettingsSupportingData(userId: string) {
  const [deletionRequest, stats] = await Promise.all([
    db.accountDeletionRequest.findUnique({
      where: { userId },
      select: {
        status: true,
        requestedAt: true,
        cancelledAt: true,
      },
    }),
    db.user.findUnique({
      where: { id: userId },
      select: {
        _count: {
          select: {
            clothingItems: true,
            outfits: true,
            trips: true,
          },
        },
      },
    }),
  ]);

  return {
    deletionRequest,
    appInfo: {
      version: packageJson.version,
      environment: process.env.NODE_ENV ?? "development",
      nextVersion: nextPackageJson.version,
    },
    dataStats: {
      clothingItems: stats?._count.clothingItems ?? 0,
      outfits: stats?._count.outfits ?? 0,
      trips: stats?._count.trips ?? 0,
    },
  };
}
