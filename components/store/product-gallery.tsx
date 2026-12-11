"use client";

import Image from "next/image";
import { useState } from "react";
import { ImageIcon } from "lucide-react";

type GalleryImage = {
  url: string;
  altText: string | null;
};

export function ProductGallery({
  images,
  productName,
}: {
  images: GalleryImage[];
  productName: string;
}) {
  const [selected, setSelected] = useState(images[0]?.url ?? null);
  const active = images.find((image) => image.url === selected) ?? images[0] ?? null;

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border bg-muted">
        {active ? (
          <Image
            src={active.url}
            alt={active.altText ?? productName}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
            priority
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-10" aria-hidden="true" />
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <ul className="flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <li key={image.url}>
              <button
                type="button"
                onClick={() => setSelected(image.url)}
                aria-label={`Lihat gambar ${index + 1}`}
                aria-pressed={active?.url === image.url}
                className={
                  active?.url === image.url
                    ? "relative size-16 overflow-hidden rounded-md ring-2 ring-foreground"
                    : "relative size-16 overflow-hidden rounded-md border opacity-80 hover:opacity-100"
                }
              >
                <Image
                  src={image.url}
                  alt={image.altText ?? `${productName} ${index + 1}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
