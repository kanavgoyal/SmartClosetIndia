import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  DeleteStoredObjectInput,
  ImageStorageProvider,
  UploadWardrobeImageInput,
  UploadedStorageImage,
} from "@/lib/storage/types";

const extensionByMimeType: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function sanitizeSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").toLowerCase();
}

function getPublicRoot() {
  return path.join(process.cwd(), "public");
}

function getAbsolutePath(storageKey: string) {
  return path.join(getPublicRoot(), storageKey.replaceAll("/", path.sep));
}

function ensureUserScopedKey(userId: string, storageKey: string) {
  const expectedPrefix = `uploads/wardrobe/${sanitizeSegment(userId)}/`;

  if (!storageKey.startsWith(expectedPrefix)) {
    throw new Error("Invalid storage key.");
  }
}

export class LocalImageStorageProvider implements ImageStorageProvider {
  async uploadWardrobeImage(input: UploadWardrobeImageInput): Promise<UploadedStorageImage> {
    const extension = extensionByMimeType[input.contentType] ?? "bin";
    const folder = `uploads/wardrobe/${sanitizeSegment(input.userId)}`;
    const filename = `${randomUUID()}.${extension}`;
    const storageKey = `${folder}/${filename}`;
    const absolutePath = getAbsolutePath(storageKey);

    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, input.buffer);

    return {
      url: `/${storageKey.replaceAll("\\", "/")}`,
      storageKey,
      filename: input.filename,
      mimeType: input.contentType,
      bytes: input.bytes,
      width: input.width,
      height: input.height,
    };
  }

  async deleteObject(input: DeleteStoredObjectInput) {
    ensureUserScopedKey(input.userId, input.storageKey);
    await rm(getAbsolutePath(input.storageKey), { force: true });
  }
}
