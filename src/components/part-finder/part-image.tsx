import * as React from "react";

import type { Part, PartColor } from "@/data/lego";
import { cn } from "@/lib/utils";

import { PartRender } from "./part-render";

interface PartImageProps {
  part: Part;
  color: PartColor;
  className?: string;
}

/**
 * Zeigt das echte Teilebild (lokal gecacht oder von Rebrickable) und fällt
 * nur dann auf die gezeichnete Illustration zurück, wenn kein Bild lädt.
 */
export function PartImage({ part, color, className }: PartImageProps) {
  const sources = React.useMemo(() => {
    const list: string[] = [];
    if (part.imageSrc) list.push(part.imageSrc);
    if (part.remoteImageUrl && part.remoteImageUrl !== part.imageSrc) {
      list.push(part.remoteImageUrl);
    }
    return list;
  }, [part.imageSrc, part.remoteImageUrl]);

  const [failedSources, setFailedSources] = React.useState<string[]>([]);
  const src = sources.find((candidate) => !failedSources.includes(candidate));

  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() =>
          setFailedSources((previous) =>
            previous.includes(src) ? previous : [...previous, src],
          )
        }
        className={cn("size-full object-contain select-none", className)}
      />
    );
  }

  return (
    <PartRender
      shape={part.shape}
      color={color.hex}
      w={part.w}
      d={part.d}
      transparent={color.transparent}
      className={className}
    />
  );
}
