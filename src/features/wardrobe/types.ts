import type {
  ClosetCategory,
  ClosetZoneType,
  ClothingImageSource,
  ClothingItemStatus,
} from "@prisma/client";
import type { UploadedWardrobeImage } from "@/features/wardrobe/upload";

export type ClothingFormInput = {
  userId: string;
  zoneId?: string;
  zoneName?: string;
  zoneType?: ClosetZoneType;
  name: string;
  category: ClosetCategory;
  subcategory?: string;
  brand?: string;
  primaryColor?: string;
  pattern?: string;
  fabric?: string;
  sizeLabel?: string;
  fitLabel?: string;
  occasion?: string;
  season?: string;
  notes?: string;
  careNotes?: string;
  purchasePrice?: number;
  purchaseDate?: Date;
  status: ClothingItemStatus;
  statusUpdatedAt?: Date;
  imageUrls?: Array<
    UploadedWardrobeImage & {
      source?: ClothingImageSource;
      isPrimary?: boolean;
    }
  >;
};

export type ClosetZoneOption = {
  id: string;
  name: string;
  type: string;
};

export type EditableClothingItem = {
  id: string;
  name: string;
  category: string;
  subcategory: string | null;
  brand: string | null;
  primaryColor: string | null;
  sizeLabel: string | null;
  fitLabel: string | null;
  status: ClothingItemStatus;
  notes: string | null;
  purchaseDate: Date | null;
  purchasePrice: number | null;
  wearCount: number;
  favorite: boolean;
  statusUpdatedAt: Date;
  seasonTags: string[];
  occasionTags: string[];
  zoneId: string | null;
  zone: ClosetZoneOption | null;
  images: UploadedWardrobeImage[];
  attributes: {
    pattern: string | null;
    material: string | null;
    careNotes: string | null;
  } | null;
  createdAt: Date;
  updatedAt: Date;
};

export type LaundryLinkageSummary = {
  totalBatches: number;
  activeBatch: {
    id: string;
    name: string | null;
    serviceType: string;
    vendorName: string | null;
    status: string;
    sentAt: Date;
    expectedReturnAt: Date | null;
  } | null;
  latestBatch: {
    id: string;
    name: string | null;
    serviceType: string;
    vendorName: string | null;
    status: string;
    sentAt: Date;
    expectedReturnAt: Date | null;
    actualReturnAt: Date | null;
    completedAt: Date | null;
    cleanedAt: Date | null;
    returnedAt: Date | null;
  };
};
