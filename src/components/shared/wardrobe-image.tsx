"use client";

import { useEffect, useMemo, useState } from "react";
import { createWardrobeFallbackImageDataUrl } from "@/lib/wardrobe-image";

type WardrobeImageProps = {
  src?: string | null;
  alt: string;
  name: string;
  category?: string | null;
  color?: string | null;
  className?: string;
};

export function WardrobeImage({
  src,
  alt,
  name,
  category,
  color,
  className,
}: WardrobeImageProps) {
  const fallbackSrc = useMemo(
    () => createWardrobeFallbackImageDataUrl({ name, category, color }),
    [category, color, name],
  );
  const [imageSrc, setImageSrc] = useState(src || fallbackSrc);

  useEffect(() => {
    setImageSrc(src || fallbackSrc);
  }, [fallbackSrc, src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (imageSrc !== fallbackSrc) {
          setImageSrc(fallbackSrc);
        }
      }}
    />
  );
}
