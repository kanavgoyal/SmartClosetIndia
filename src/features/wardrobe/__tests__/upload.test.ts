import { ClothingImageSource } from "@prisma/client";
import { uploadedWardrobeImageSchema, validateWardrobeImageFile } from "@/features/wardrobe/upload";

describe("wardrobe upload validation", () => {
  it("accepts supported image files within the limit", () => {
    const result = validateWardrobeImageFile({
      type: "image/jpeg",
      size: 1024 * 1024,
      name: "shirt.jpg",
    });

    expect(result).toBeNull();
  });

  it("rejects unsupported file types", () => {
    const result = validateWardrobeImageFile({
      type: "application/pdf",
      size: 1024,
      name: "shirt.pdf",
    });

    expect(result).toMatch(/jpg, png, or webp/i);
  });

  it("rejects missing filenames", () => {
    const result = validateWardrobeImageFile({
      type: "image/jpeg",
      size: 1024,
      name: " ",
    });

    expect(result).toMatch(/filename is required/i);
  });

  it("validates uploaded image metadata payloads", () => {
    const result = uploadedWardrobeImageSchema.safeParse({
      url: "https://example.com/image.jpg",
      storageKey: "uploads/wardrobe/user-1/image.jpg",
      filename: "image.jpg",
      mimeType: "image/jpeg",
      bytes: 2048,
      width: 1200,
      height: 1600,
      source: ClothingImageSource.USER_UPLOAD,
      isPrimary: true,
    });

    expect(result.success).toBe(true);
  });

  it("rejects invalid image deletion payloads", async () => {
    const { wardrobeImageDeletionSchema } = await import("@/features/wardrobe/upload");

    const result = wardrobeImageDeletionSchema.safeParse({
      storageKey: "../unsafe-path.jpg",
    });

    expect(result.success).toBe(false);
  });
});
