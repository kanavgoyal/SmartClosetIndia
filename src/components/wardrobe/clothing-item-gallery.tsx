"use client";

import { useEffect, useState } from "react";
import { Shirt } from "lucide-react";
import { WardrobeImage } from "@/components/shared/wardrobe-image";
import type { UploadedWardrobeImage } from "@/features/wardrobe/upload";
import { cn } from "@/lib/utils";

type ClothingItemGalleryProps = {
  images: UploadedWardrobeImage[];
  itemName: string;
};

export function ClothingItemGallery({ images, itemName }: ClothingItemGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const primaryIndex = images.findIndex((image) => image.isPrimary);
    setSelectedIndex(primaryIndex >= 0 ? primaryIndex : 0);
  }, [images]);

  const selectedImage = images[selectedIndex];

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-border/70 bg-secondary/40">
        {selectedImage ? (
          <WardrobeImage
            src={selectedImage.url}
            alt={selectedImage.filename || itemName}
            name={itemName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-full bg-background/80 p-4">
                <Shirt className="h-8 w-8" />
              </div>
              <p className="text-sm">No item imagery uploaded yet</p>
            </div>
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className={cn(
                "relative aspect-square overflow-hidden rounded-[1.25rem] border transition",
                selectedIndex === index
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border/70 hover:border-primary/40",
              )}
            >
              <WardrobeImage
                src={image.url}
                alt={image.filename || itemName}
                name={itemName}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
