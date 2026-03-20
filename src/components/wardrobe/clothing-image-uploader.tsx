"use client";

import { ImagePlus, LoaderCircle, Trash2, UploadCloud } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { UploadedWardrobeImage } from "@/features/wardrobe/upload";
import { validateWardrobeImageFile } from "@/features/wardrobe/upload";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type UploadingPreview = {
  id: string;
  name: string;
  previewUrl: string;
  progress: number;
};

type ClothingImageUploaderProps = {
  images: UploadedWardrobeImage[];
  disabled?: boolean;
  onChange: (images: UploadedWardrobeImage[]) => void;
  onRemoveImage: (image: UploadedWardrobeImage) => Promise<void> | void;
  onUploadComplete?: (image: UploadedWardrobeImage) => Promise<void> | void;
};

function readImageDimensions(file: File) {
  return new Promise<{ width?: number; height?: number }>((resolve) => {
    const previewUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
      URL.revokeObjectURL(previewUrl);
    };

    image.onerror = () => {
      resolve({});
      URL.revokeObjectURL(previewUrl);
    };

    image.src = previewUrl;
  });
}

function uploadWardrobeImage(
  file: File,
  onProgress: (progress: number) => void,
): Promise<UploadedWardrobeImage> {
  return new Promise(async (resolve, reject) => {
    const dimensions = await readImageDimensions(file);
    const formData = new FormData();
    formData.append("file", file);

    if (dimensions.width) {
      formData.append("width", String(dimensions.width));
    }

    if (dimensions.height) {
      formData.append("height", String(dimensions.height));
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/uploads/wardrobe");
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) {
        return;
      }

      onProgress(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response?.image) {
        resolve(xhr.response.image as UploadedWardrobeImage);
        return;
      }

      reject(new Error(xhr.response?.message ?? "Image upload failed."));
    };

    xhr.onerror = () => {
      reject(new Error("Image upload failed."));
    };

    xhr.send(formData);
  });
}

export function ClothingImageUploader({
  images,
  disabled,
  onChange,
  onRemoveImage,
  onUploadComplete,
}: ClothingImageUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<UploadingPreview[]>([]);

  const uploadFiles = async (files: FileList | File[]) => {
    const fileList = Array.from(files);
    let nextImages = [...images];
    setUploadError(null);

    for (const file of fileList) {
      const validationError = validateWardrobeImageFile({
        type: file.type,
        size: file.size,
        name: file.name,
      });

      if (validationError) {
        setUploadError(validationError);
        notify.error("Image rejected", validationError);
        continue;
      }

      const uploadId = `${file.name}-${file.size}-${Date.now()}`;
      const previewUrl = URL.createObjectURL(file);
      setUploading((current) => [
        ...current,
        {
          id: uploadId,
          name: file.name,
          previewUrl,
          progress: 0,
        },
      ]);

      try {
        const uploadedImage = await uploadWardrobeImage(file, (progress) => {
          setUploading((current) =>
            current.map((entry) =>
              entry.id === uploadId
                ? {
                    ...entry,
                    progress,
                  }
                : entry,
            ),
          );
        });

        nextImages = [
          ...nextImages,
          {
            ...uploadedImage,
            isPrimary: nextImages.length === 0,
          },
        ];
        onChange(nextImages);
        await onUploadComplete?.(uploadedImage);
        notify.success("Image uploaded", `${file.name} is ready to attach.`);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Image upload failed.";
        setUploadError(message);
        notify.error("Upload failed", message);
      } finally {
        URL.revokeObjectURL(previewUrl);
        setUploading((current) => current.filter((entry) => entry.id !== uploadId));
      }
    }

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-4">
      <div
        role="presentation"
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (disabled) {
            return;
          }
          uploadFiles(event.dataTransfer.files);
        }}
        className={cn(
          "rounded-[1.75rem] border border-dashed p-6 transition",
          isDragging
            ? "border-primary bg-primary/10"
            : "border-border/70 bg-gradient-to-br from-background via-background to-secondary/40",
        )}
      >
        <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium">Wardrobe imagery</p>
                <p className="text-sm text-muted-foreground">
                  Drag images here or choose files. JPG, PNG, and WebP up to 5 MB.
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              disabled={disabled}
              onChange={(event) => {
                if (!event.target.files?.length) {
                  return;
                }

                uploadFiles(event.target.files);
              }}
            />
            <Button type="button" variant="outline" disabled={disabled} onClick={() => inputRef.current?.click()}>
              <ImagePlus className="mr-2 h-4 w-4" />
              Choose images
            </Button>
          </div>
        </div>
      </div>

      {uploadError ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {uploadError}
        </div>
      ) : null}

      {uploading.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {uploading.map((entry) => (
            <div key={entry.id} className="overflow-hidden rounded-[1.5rem] border border-border/70 bg-background/80">
              <div className="relative aspect-[4/3] overflow-hidden bg-secondary/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={entry.previewUrl} alt={entry.name} className="h-full w-full object-cover" />
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium">{entry.name}</p>
                  <LoaderCircle className="h-4 w-4 animate-spin text-primary" />
                </div>
                <div className="h-2 rounded-full bg-secondary">
                  <div
                    className="h-2 rounded-full bg-primary transition-all"
                    style={{ width: `${Math.max(entry.progress, 8)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {images.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((image, index) => (
            <div
              key={`${image.url}-${index}`}
              className="overflow-hidden rounded-[1.5rem] border border-border/70 bg-background/80"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-secondary/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.filename} className="h-full w-full object-cover" />
                {image.isPrimary ? (
                  <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium">
                    Primary
                  </span>
                ) : null}
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="truncate text-sm font-medium">{image.filename}</p>
                    <p className="text-xs text-muted-foreground">
                      {image.width && image.height ? `${image.width} x ${image.height}` : "Image metadata ready"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    onClick={() => void onRemoveImage(image)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
