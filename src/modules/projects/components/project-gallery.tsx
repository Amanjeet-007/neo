"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { GalleryImage } from "../project.types";

export function ProjectGallery({ images }: { images: GalleryImage[] }) {
  const [open, setOpen] = useState<number | null>(null);

  const step = useCallback(
    (dir: 1 | -1) =>
      setOpen((i) => (i === null ? null : (i + dir + images.length) % images.length)),
    [images.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  if (!images.length) return null;

  return (
    <>
      <div className="flex snap-x gap-4 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {images.map((img, i) => (
          <button
            key={img.url + i}
            type="button"
            onClick={() => setOpen(i)}
            className="group w-72 shrink-0 snap-start text-left sm:w-96"
          >
            <div className="overflow-hidden rounded-2xl border border-border bg-surface-2">
              <img
                src={img.url}
                alt={img.caption}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover transition group-hover:scale-[1.02]"
              />
            </div>
            {img.caption && <p className="mt-2 text-sm text-muted">{img.caption}</p>}
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setOpen(null)}
        >
          <button className="absolute right-4 top-4 text-white/80 hover:text-white" aria-label="Close">
            <X />
          </button>
          {images.length > 1 && (
            <>
              <button
                className="absolute left-4 text-white/80 hover:text-white"
                onClick={(e) => (e.stopPropagation(), step(-1))}
                aria-label="Previous"
              >
                <ChevronLeft size={32} />
              </button>
              <button
                className="absolute right-4 text-white/80 hover:text-white"
                onClick={(e) => (e.stopPropagation(), step(1))}
                aria-label="Next"
              >
                <ChevronRight size={32} />
              </button>
            </>
          )}
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <img src={images[open].url} alt={images[open].caption} className="max-h-[80vh] rounded-xl" />
            {images[open].caption && (
              <figcaption className="mt-3 text-center text-sm text-white/80">
                {images[open].caption}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </>
  );
}
