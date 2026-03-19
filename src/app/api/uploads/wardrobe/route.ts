import { NextRequest } from "next/server";
import { getImageStorageProvider } from "@/lib/storage";
import { requireCurrentUser } from "@/lib/auth/session";
import {
  validateWardrobeImageFile,
  wardrobeImageDeletionSchema,
} from "@/features/wardrobe/upload";
import { jsonError, jsonSuccess } from "@/lib/api-response";

function parseOptionalInt(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !value) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();

    if (!request.headers.get("content-type")?.includes("multipart/form-data")) {
      return jsonError("Upload requests must use multipart form data.", 415);
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError("No image file was provided.", 400);
    }

    const validationError = validateWardrobeImageFile({
      type: file.type,
      size: file.size,
      name: file.name,
    });

    if (validationError) {
      return jsonError(validationError, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const provider = getImageStorageProvider();
    const image = await provider.uploadWardrobeImage({
      userId: user.id,
      filename: file.name,
      contentType: file.type,
      bytes: file.size,
      buffer,
      width: parseOptionalInt(formData.get("width")),
      height: parseOptionalInt(formData.get("height")),
    });

    return jsonSuccess({ image }, 201);
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return jsonError("Unauthorized", 401);
    }

    return jsonError("Image upload failed.", 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireCurrentUser();

    if (!request.headers.get("content-type")?.includes("application/json")) {
      return jsonError("Deletion requests must use JSON.", 415);
    }

    const body = await request.json().catch(() => null);
    const parsed = wardrobeImageDeletionSchema.safeParse(body);

    if (!parsed.success) {
      return jsonError(parsed.error.flatten().fieldErrors.storageKey?.[0] ?? "Storage key is required.", 400);
    }

    const provider = getImageStorageProvider();
    await provider.deleteObject({
      userId: user.id,
      storageKey: parsed.data.storageKey,
    });

    return jsonSuccess({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return jsonError("Unauthorized", 401);
    }

    if (error instanceof Error && error.message === "Invalid storage key.") {
      return jsonError("Storage key is invalid.", 400);
    }

    return jsonError("Image deletion failed.", 500);
  }
}
