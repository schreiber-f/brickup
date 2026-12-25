import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookmarkAdd02Icon,
  BookmarkCheck02Icon,
  CheckListIcon,
  CheckmarkCircle02Icon,
  Copy01Icon,
  InformationCircleIcon,
  MinusSignIcon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  displayCategory,
  partTotal,
  type Part,
  type PartColor,
} from "@/data/lego";
import { cn } from "@/lib/utils";

import { PartImage } from "./part-image";
import { ColorDot } from "./part-tile";

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    const ok = await copyText(value);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <span className="inline-flex items-center gap-0.5">
      <span className="tabular-nums">{value}</span>
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`${label} kopieren`}
              className="grid size-6 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-white/[.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
            />
          }
        >
          <HugeiconsIcon
            icon={copied ? Tick02Icon : Copy01Icon}
            strokeWidth={2}
            className={cn("size-3.5", copied && "text-success")}
          />
        </TooltipTrigger>
        <TooltipContent side="top">
          {copied ? "Kopiert" : "Kopieren"}
        </TooltipContent>
      </Tooltip>
    </span>
  );
}

interface PartDetailProps {
  part: Part;
  color: PartColor;
  picked: number;
  wasListed: boolean;
  onAddToList: () => void;
  onRemoveFromList: () => void;
  onSetPicked: (value: number) => void;
}

export function PartDetail({
  part,
  color,
  picked,
  wasListed,
  onAddToList,
  onRemoveFromList,
  onSetPicked,
}: PartDetailProps) {
  const total = partTotal(part);
  const complete = picked >= total;

  return (
    <div className="flex flex-col">
      <div className="px-4 pb-2 pt-3">
        <p className="text-[11.5px] font-medium text-muted-foreground">
          Teil-Details
        </p>
      </div>

      <div className="px-4">
        <div className="part-well relative flex h-[164px] items-center justify-center overflow-hidden rounded-xl border border-black/10">
          <span className="absolute left-3 top-3 inline-flex h-6 items-center rounded-lg bg-[#0b1526] px-2 text-[11.5px] font-semibold tabular-nums text-white shadow-sm">
            ×{total} im Set
          </span>

          {color.transparent && (
            <span className="absolute right-3 top-3 rounded-full border border-black/5 bg-white/80 px-2 py-0.5 text-[10px] font-medium text-[#243247]">
              Transparent
            </span>
          )}

          <PartImage
            part={part}
            color={color}
            className="size-full p-3 pt-7"
          />

          {complete && (
            <span className="absolute bottom-3 left-3 inline-flex h-6 items-center gap-1.5 rounded-lg bg-[#0f5132] px-2 text-[10.5px] font-semibold text-white shadow-sm">
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2.4}
                className="size-3.5!"
              />
              Komplett rausgesucht
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-0.5 px-4 pt-3">
        <h3 className="font-display text-[21px] font-semibold leading-[1.12] tracking-[-0.015em] text-foreground">
          {part.name}
        </h3>
        <div className="mt-0.5 flex items-center gap-2 text-[12.5px] text-muted-foreground">
          <ColorDot color={color} className="size-3" />
          <span>{color.name}</span>
          <span aria-hidden="true" className="text-white/20">
            ·
          </span>
          <span>{displayCategory(part.category)}</span>
        </div>
      </div>

      <dl className="mx-4 mt-3 flex flex-col divide-y divide-white/[.06] border-y border-white/[.06] text-[12px]">
        <div className="flex items-center justify-between gap-3 py-1.5">
          <dt className="text-muted-foreground">Teile-Nr.</dt>
          <dd className="font-medium text-foreground">
            <CopyValue label="Teile-Nummer" value={part.partNum} />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-1.5">
          <dt className="text-muted-foreground">Element-ID</dt>
          <dd className="font-medium text-foreground">
            {part.elementId ? (
              <CopyValue label="Element-ID" value={part.elementId} />
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-1.5">
          <dt className="text-muted-foreground">Kategorie</dt>
          <dd className="font-medium text-foreground">
            {displayCategory(part.category)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-1.5">
          <dt className="text-muted-foreground">Menge</dt>
          <dd className="font-medium tabular-nums text-foreground">
            {part.quantity}
            {part.spare > 0 && (
              <span className="font-normal text-muted-foreground">
                {" "}
                + {part.spare} Ersatz
              </span>
            )}
          </dd>
        </div>
      </dl>

      <div className="p-4 pt-3.5">
        <div className="rounded-xl border border-line bg-raised p-3">
          {!wasListed ? (
            <div className="flex flex-col gap-2.5">
              <Button
                variant="lego"
                onClick={onAddToList}
                className="h-10 w-full rounded-lg text-[13px] font-semibold"
              >
                <HugeiconsIcon
                  icon={BookmarkAdd02Icon}
                  data-icon="inline-start"
                  strokeWidth={2}
                />
                Auf die Suchliste
              </Button>
              <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                Sammle Teile auf der Suchliste und hake sie ab, während du sie
                aus dem Kasten nimmst.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-lego-yellow">
                  <HugeiconsIcon
                    icon={BookmarkCheck02Icon}
                    strokeWidth={2}
                    className="size-4!"
                  />
                  Auf der Suchliste
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onRemoveFromList}
                  className="-mr-1.5 h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Entfernen
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Rausgesucht
                  </p>
                  <p className="mt-0.5 font-display text-[21px] font-semibold leading-none tabular-nums text-foreground">
                    {picked}
                    <span className="text-[15px] font-medium text-muted-foreground">
                      {" "}
                      / {total}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Ein Teil weniger rausgesucht"
                    disabled={picked <= 0}
                    onClick={() => onSetPicked(picked - 1)}
                    className="size-9 rounded-lg border-line bg-panel"
                  >
                    <HugeiconsIcon icon={MinusSignIcon} strokeWidth={2} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Ein Teil mehr rausgesucht"
                    disabled={picked >= total}
                    onClick={() => onSetPicked(picked + 1)}
                    className="size-9 rounded-lg border-line bg-panel"
                  >
                    <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} />
                  </Button>
                </div>
              </div>

              {complete ? (
                <div className="flex h-8 items-center justify-center gap-1.5 rounded-lg bg-success/12 text-[12px] font-medium text-success">
                  <HugeiconsIcon
                    icon={CheckmarkCircle02Icon}
                    strokeWidth={2}
                    className="size-4!"
                  />
                  Vollständig rausgesucht
                </div>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => onSetPicked(total)}
                  className="h-8 w-full rounded-lg text-[12px]"
                >
                  <HugeiconsIcon
                    icon={CheckListIcon}
                    data-icon="inline-start"
                    strokeWidth={2}
                  />
                  Alle {total} raussuchen
                </Button>
              )}
            </div>
          )}
        </div>

        {part.spare > 0 && (
          <p className="mt-2.5 flex gap-2 text-[11px] leading-relaxed text-muted-foreground">
            <HugeiconsIcon
              icon={InformationCircleIcon}
              strokeWidth={1.8}
              className="mt-0.5 size-3.5! shrink-0"
            />
            <span>
              Enthält {part.quantity} reguläre Teile und {part.spare}{" "}
              Ersatzteil.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
