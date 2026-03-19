import { db } from "@/lib/db";
import type { ClosetZoneOption, EditableClothingItem } from "@/features/wardrobe/types";
import {
  buildClosetZoneSummaries,
  buildZoneDetailSuggestions,
  type ClosetZoneSummary,
  type OrganizationSuggestion,
} from "@/features/closet-zones/suggestions";

export type ClosetZoneDetailItem = Pick<
  EditableClothingItem,
  | "id"
  | "name"
  | "category"
  | "subcategory"
  | "brand"
  | "primaryColor"
  | "status"
  | "favorite"
  | "wearCount"
  | "images"
  | "updatedAt"
>;

export type ClosetZoneDetailData = {
  zone: (ClosetZoneOption & {
    description: string | null;
    itemCount: number;
    favoriteItemCount: number;
    dominantCategory: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) | null;
  items: ClosetZoneDetailItem[];
  suggestions: OrganizationSuggestion[];
};

function mapZoneItems(
  items: Array<{
    id: string;
    name: string;
    category: string;
    subcategory: string | null;
    brand: string | null;
    primaryColor: string | null;
    status: EditableClothingItem["status"];
    favorite: boolean;
    wearCount: number;
    updatedAt: Date;
    images: Array<{
      url: string;
      storageKey: string | null;
      filename: string | null;
      mimeType: string | null;
      bytes: number | null;
      width: number | null;
      height: number | null;
      source: EditableClothingItem["images"][number]["source"];
      isPrimary: boolean;
    }>;
  }>,
): ClosetZoneDetailItem[] {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    subcategory: item.subcategory,
    brand: item.brand,
    primaryColor: item.primaryColor,
    status: item.status,
    favorite: item.favorite,
    wearCount: item.wearCount,
    updatedAt: item.updatedAt,
    images: item.images.map((image) => ({
      url: image.url,
      storageKey: image.storageKey ?? "",
      filename: image.filename ?? "image",
      mimeType: image.mimeType ?? "image/jpeg",
      bytes: image.bytes ?? 0,
      width: image.width ?? undefined,
      height: image.height ?? undefined,
      source: image.source,
      isPrimary: image.isPrimary,
    })),
  }));
}

function mapItemsForSuggestions(
  zone: ClosetZoneOption & { createdAt: Date; updatedAt: Date },
  items: ClosetZoneDetailItem[],
): EditableClothingItem[] {
  return items.map((item) => ({
    ...item,
    sizeLabel: null,
    fitLabel: null,
    notes: null,
    purchaseDate: null,
    purchasePrice: null,
    statusUpdatedAt: zone.updatedAt,
    seasonTags: [],
    occasionTags: [],
    zoneId: zone.id,
    zone: {
      id: zone.id,
      name: zone.name,
      type: zone.type,
    },
    attributes: null,
    createdAt: zone.createdAt,
  }));
}

export async function getClosetZoneDetailData(
  userId: string,
  zoneId: string,
): Promise<ClosetZoneDetailData> {
  const zone = await db.closetZone.findFirst({
    where: {
      id: zoneId,
      userId,
    },
    select: {
      id: true,
      name: true,
      type: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      items: {
        orderBy: [{ favorite: "desc" }, { updatedAt: "desc" }],
        select: {
          id: true,
          name: true,
          category: true,
          subcategory: true,
          brand: true,
          primaryColor: true,
          status: true,
          favorite: true,
          wearCount: true,
          updatedAt: true,
          images: {
            orderBy: {
              sortOrder: "asc",
            },
            select: {
              url: true,
              storageKey: true,
              filename: true,
              mimeType: true,
              bytes: true,
              width: true,
              height: true,
              source: true,
              isPrimary: true,
            },
          },
        },
      },
    },
  });

  if (!zone) {
    return {
      zone: null,
      items: [],
      suggestions: [],
    };
  }

  const items = mapZoneItems(zone.items);
  const suggestionItems = mapItemsForSuggestions(zone, items);
  const summary = buildClosetZoneSummaries(
    [
      {
        id: zone.id,
        name: zone.name,
        type: zone.type,
        description: zone.description,
      },
    ],
    suggestionItems,
  )[0] as ClosetZoneSummary;

  return {
    zone: {
      id: zone.id,
      name: zone.name,
      type: zone.type,
      description: zone.description,
      itemCount: summary.itemCount,
      favoriteItemCount: summary.favoriteItemCount,
      dominantCategory: summary.dominantCategory,
      createdAt: zone.createdAt,
      updatedAt: zone.updatedAt,
    },
    items,
    suggestions: buildZoneDetailSuggestions(summary, suggestionItems),
  };
}
