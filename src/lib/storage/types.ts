export const imageUploadMimeTypes = ["image/jpeg", "image/png", "image/webp"] as const;

export type UploadedStorageImage = {
  url: string;
  storageKey: string;
  filename: string;
  mimeType: string;
  bytes: number;
  width?: number;
  height?: number;
};

export type UploadWardrobeImageInput = {
  userId: string;
  filename: string;
  contentType: string;
  bytes: number;
  buffer: Buffer;
  width?: number;
  height?: number;
};

export type DeleteStoredObjectInput = {
  userId: string;
  storageKey: string;
};

export interface ImageStorageProvider {
  uploadWardrobeImage(input: UploadWardrobeImageInput): Promise<UploadedStorageImage>;
  deleteObject(input: DeleteStoredObjectInput): Promise<void>;
}
