"use client";

import Image from "next/image";
import { useState } from "react";

type Props = {
  name: string;
  images: string[];
};

export default function ProductGallery({ name, images }: Props) {
  const [selectedImage, setSelectedImage] = useState(0);
  const currentImage = images[selectedImage];
  if (!currentImage) {
    return (
      <div role="status" className="grid aspect-square place-items-center rounded border border-[var(--gold)]/30 bg-[var(--ivory)] text-[var(--charcoal)]/60">
        Product image coming soon
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-square overflow-hidden bg-white">
        <Image
          src={currentImage}
          alt={name}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-contain"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-6">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setSelectedImage(index)}
              aria-label={`Show image ${index + 1} of ${name}`}
              aria-pressed={selectedImage === index}
              className={`relative aspect-square overflow-hidden border bg-white ${
                selectedImage === index ? "border-[var(--maroon)]" : "border-[var(--gold)]/40"
              }`}
            >
              <Image
                src={image}
                alt={name}
                fill
                sizes="120px"
                className="object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
