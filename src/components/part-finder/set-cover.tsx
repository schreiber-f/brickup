import * as React from "react";

import type { LegoSet } from "@/data/lego";
import { cn } from "@/lib/utils";

import { PartRender } from "./part-render";

interface SetCoverProps {
  set: LegoSet;
  className?: string;
}

export function SetCover({ set, className }: SetCoverProps) {
  const sources = React.useMemo(() => {
    const list: string[] = [];
    if (set.imageSrc) list.push(set.imageSrc);
    if (set.remoteImageUrl && set.remoteImageUrl !== set.imageSrc) {
      list.push(set.remoteImageUrl);
    }
    return list;
  }, [set.imageSrc, set.remoteImageUrl]);

  const [failedSources, setFailedSources] = React.useState<string[]>([]);
  const src = sources.find((candidate) => !failedSources.includes(candidate));

  return (
    <div
      className={cn(
        "relative size-14 shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-[0_6px_14px_-8px_rgba(0,0,0,0.8)]",
        className,
      )}
      style={{
        background: `linear-gradient(145deg, ${set.cover.from}, ${set.cover.to})`,
      }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() =>
            setFailedSources((previous) =>
              previous.includes(src) ? previous : [...previous, src],
            )
          }
          className="size-full object-cover"
        />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.4) 0.8px, transparent 0.8px)",
              backgroundSize: "8px 8px",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-3 -right-3 size-9 rounded-full opacity-80"
            style={{ background: set.cover.accent }}
          />
          <PartRender
            shape={set.cover.shape}
            color={set.cover.color}
            w={2}
            d={2}
            className="absolute inset-0 size-full p-1 drop-shadow-[0_3px_3px_rgba(0,0,0,0.35)]"
          />
        </>
      )}
    </div>
  );
}
