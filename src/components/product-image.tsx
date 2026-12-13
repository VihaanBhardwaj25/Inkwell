"use client";

import clsx from "clsx";
import Image from "next/image";
import { useState } from "react";

/** Local studio illustrations go through next/image; admin-supplied remote URLs fall back gracefully. */
export function ProductImage({
  src,
  alt,
  sizes = "(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw",
  priority,
  className,
}: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const url = failed || !src ? "/products/placeholder.webp" : src;
  return (
    <Image
      src={url}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!url.startsWith("/")}
      onError={() => setFailed(true)}
      className={clsx("object-cover", className)}
    />
  );
}
