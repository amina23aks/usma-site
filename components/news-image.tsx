"use client";
import Image from "next/image";
import { useState } from "react";
import { imageDeliveryUrl } from "@/lib/media/urls";
import type { NewsPhoto } from "@/lib/media/types";

const cloudinaryLoader = ({ src, width }: { src: string; width: number }) => imageDeliveryUrl(src, width);
export default function NewsImage({ photo, className, fill = false, sizes, preload = false }: {
  photo: NewsPhoto;
  className?: string;
  fill?: boolean;
  sizes: string;
  preload?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === photo.src;
  const source = failed ? { ...photo, managed: false } : photo;
  return (
    <Image
      className={className}
      style={photo.position ? { objectPosition: photo.position } : undefined}
      src={failed ? "/images/photo-unavailable.svg" : photo.src}
      alt={failed ? "Photo temporairement indisponible" : photo.alt}
      {...(fill ? { fill: true } : { width: source.width, height: source.height })}
      sizes={sizes}
      preload={preload}
      loader={source.managed ? cloudinaryLoader : undefined}
      onError={failed ? undefined : () => setFailedSrc(photo.src)}
    />
  );
}
