"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  placeholderLabel?: string;
};

/**
 * Renders a Next.js fill image with an automatic branded MyMumbai fallback
 * when the image URL is missing or fails to load, preventing broken alt text.
 */
export default function SafeCategoryImage({
  src,
  alt,
  sizes,
  priority = false,
  className = "object-cover",
  placeholderLabel = "MyMumbai",
}: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const validSrc = src && src !== failedSrc ? src : null;

  if (!validSrc) {
    return (
      <div className="category-image-placeholder" aria-hidden="true">
        <span className="category-image-placeholder-mark font-serif">M</span>
        <span className="category-image-placeholder-text">{placeholderLabel}</span>
      </div>
    );
  }

  return (
    <Image
      src={validSrc}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={className}
      onError={() => setFailedSrc(validSrc)}
    />
  );
}
