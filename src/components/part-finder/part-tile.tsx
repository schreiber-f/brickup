import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookmarkAdd02Icon,
  BookmarkCheck02Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Part, PartColor } from "@/data/lego";
import { cn } from "@/lib/utils";

import { PartImage } from "./part-image";

export function ColorDot({
  color,
  className,
}: {
  color: PartColor;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-full border border-black/25 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]",
        className,
      )}
      style={{
        background: color.transparent
          ? `linear-gradient(135deg, ${color.hex} 0 42%, #ffffff 42% 58%, ${color.hex} 58% 100%)`
          : color.hex,
      }}
    />
  );
}

export function PartThumb({
  part,
  color,
  className,
}: {
  part: Part;
  color: PartColor;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "part-well flex shrink-0 items-center justify-center overflow-hidden rounded-lg",
        className,
      )}
    >
      <PartImage part={part} color={color} className="size-full p-1" />
    </div>
  );
}

function BookmarkButton({
  part,
  itemLabel,
  listed,
  onToggleList,
  className,
}: {
  part: Part;
  itemLabel: string;
  listed: boolean;
  onToggleList: (partId: string) => void;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={
              listed
                ? `${itemLabel} von der Suchliste entfernen`
                : `${itemLabel} auf die Suchliste setzen`
            }
            aria-pressed={listed}
            onClick={(event) => {
              event.stopPropagation();
              onToggleList(part.id);
            }}
            className={cn(
              "grid size-7 place-items-center rounded-lg shadow-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#0b1526] active:translate-y-px",
              listed
                ? "bg-[#0b1526] text-lego-yellow hover:bg-[#162b47]"
                : "bg-white/90 text-[#1a2a40] hover:bg-lego-yellow hover:text-[#101827]",
              className,
            )}
          />
        }
      >
        <HugeiconsIcon
          icon={listed ? BookmarkCheck02Icon : BookmarkAdd02Icon}
          strokeWidth={1.9}
          className="size-4"
        />
      </TooltipTrigger>
      <TooltipContent side="top">
        {listed ? "Von der Suchliste nehmen" : "Auf die Suchliste"}
      </TooltipContent>
    </Tooltip>
  );
}

interface PartTileProps {
  part: Part;
  color: PartColor;
  total: number;
  picked: number;
  selected: boolean;
  listed: boolean;
  onSelect: (partId: string) => void;
  onToggleList: (partId: string) => void;
}

export function PartTile({
  part,
  color,
  total,
  picked,
  selected,
  listed,
  onSelect,
  onToggleList,
}: PartTileProps) {
  const complete = picked >= total;

  return (
    <article
      className={cn(
        "group relative rounded-xl border transition-[border-color,background-color,box-shadow] duration-150",
        selected
          ? "border-lego-yellow/80 bg-raised shadow-[0_0_0_1px_rgba(250,204,21,0.28),0_14px_26px_-18px_rgba(0,0,0,0.9)]"
          : "border-line/90 bg-panel hover:border-[#3d5c85] hover:bg-raised",
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(part.id)}
        aria-pressed={selected}
        aria-label={`${part.name} (${color.name}), ${total} Stück`}
        className="block w-full rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className="part-well relative m-1.5 mb-0 flex h-[96px] items-center justify-center overflow-hidden rounded-[9px]">
          <PartImage
            part={part}
            color={color}
            className="h-[92px] w-[92%] p-1"
          />

          <span className="absolute right-1.5 top-1.5 inline-flex h-5 items-center rounded-md bg-[#0b1526]/90 px-1.5 text-[11px] font-semibold tabular-nums text-white shadow-sm">
            ×{total}
          </span>

          {complete ? (
            <span className="absolute bottom-1.5 left-1.5 inline-flex h-5 items-center gap-1 rounded-md bg-[#0f5132] px-1.5 text-[10px] font-semibold text-white">
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2.4}
                className="size-3!"
              />
              Rausgesucht
            </span>
          ) : (
            part.spare > 0 && (
              <span className="absolute bottom-1.5 left-1.5 inline-flex h-5 items-center rounded-md bg-white/85 px-1.5 text-[10px] font-medium text-[#0b1526]">
                +{part.spare} Ersatz
              </span>
            )
          )}
        </div>

        <div className="px-2.5 pb-2.5 pt-2">
          <p className="line-clamp-2 min-h-[2.75em] text-[13px] font-medium leading-snug text-foreground">
            {part.name}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <ColorDot color={color} />
            <span className="truncate">{color.name}</span>
          </div>
        </div>
      </button>

      <BookmarkButton
        part={part}
        itemLabel={`${part.name} (${color.name})`}
        listed={listed}
        onToggleList={onToggleList}
        className="absolute left-3 top-3 z-10"
      />
    </article>
  );
}

interface PartRowProps {
  part: Part;
  color: PartColor;
  total: number;
  picked: number;
  selected: boolean;
  listed: boolean;
  onSelect: (partId: string) => void;
  onToggleList: (partId: string) => void;
}

export function PartRow({
  part,
  color,
  total,
  picked,
  selected,
  listed,
  onSelect,
  onToggleList,
}: PartRowProps) {
  const complete = picked >= total;

  return (
    <article
      className={cn(
        "group relative flex items-center gap-2 rounded-xl border p-2 pr-1.5 transition-[border-color,background-color,box-shadow] duration-150",
        selected
          ? "border-lego-yellow/80 bg-raised shadow-[0_0_0_1px_rgba(250,204,21,0.25)]"
          : "border-line/90 bg-panel hover:border-[#3d5c85] hover:bg-raised",
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(part.id)}
        aria-pressed={selected}
        aria-label={`${part.name} (${color.name}), ${total} Stück`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <PartThumb part={part} color={color} className="size-[54px]" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium text-foreground">
            {part.name}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <ColorDot color={color} />
            <span className="truncate">{color.name}</span>
          </div>
          <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground/80 xl:hidden">
            {part.elementId
              ? `${part.partNum} · ${part.elementId}`
              : part.partNum}
          </p>
        </div>

        <div className="hidden shrink-0 text-right xl:block">
          <p className="text-[10.5px] text-muted-foreground">
            Teile-Nr. · Element-ID
          </p>
          <p className="mt-0.5 text-[11.5px] tabular-nums text-foreground/80">
            {part.partNum} · {part.elementId ?? "—"}
          </p>
        </div>

        <div className="w-14 shrink-0 text-right">
          <p className="font-display text-[15px] font-semibold leading-none tabular-nums text-foreground">
            ×{total}
          </p>
          <p
            className={cn(
              "mt-1 whitespace-nowrap text-[10.5px] leading-tight",
              complete ? "text-success" : "text-muted-foreground",
            )}
          >
            {complete
              ? "fertig"
              : picked > 0
                ? `${picked} raus`
                : part.spare > 0
                  ? `+${part.spare} Ersatz`
                  : "offen"}
          </p>
        </div>
      </button>

      <BookmarkButton
        part={part}
        itemLabel={`${part.name} (${color.name})`}
        listed={listed}
        onToggleList={onToggleList}
        className="shrink-0"
      />
    </article>
  );
}
