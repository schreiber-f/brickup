import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowReloadHorizontalIcon,
  CheckListIcon,
} from "@hugeicons/core-free-icons";

import { Spinner } from "@/components/ui/spinner";
import { formatNumber, type LegoSet } from "@/data/lego";
import type { ImageProgressState } from "@/hooks/use-library";

import { StudProgress } from "./stud-progress";

interface SetBannerProps {
  set: LegoSet;
  pickCount: number;
  pickedPieces: number;
  totalPieces: number;
  donePositions: number;
  imagesPending?: number;
  imageProgress?: ImageProgressState | null;
  onRetryImages?: () => void;
  onOpenList: () => void;
}

export function SetBanner({
  set,
  pickCount,
  pickedPieces,
  totalPieces,
  donePositions,
  imagesPending = 0,
  imageProgress = null,
  onRetryImages,
  onOpenList,
}: SetBannerProps) {
  const hasItems = pickCount > 0;

  const progressActive = Boolean(
    imageProgress && !imageProgress.finished && imageProgress.total > 0,
  );
  const failedImages = imageProgress?.finished ? imageProgress.failed : 0;
  const missingImages = imagesPending > 0 && !progressActive;
  const showImageStatus = progressActive || missingImages || failedImages > 0;

  return (
    <section
      aria-label="Aktuelles Set"
      className="relative shrink-0 overflow-hidden rounded-2xl border border-line bg-panel"
    >
      <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute -right-16 -top-28 size-72 rounded-full bg-[#3b82f6]/10 blur-3xl" />

      <div className="relative flex flex-col gap-5 p-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-6 lg:py-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-[72px] w-[82px] shrink-0 flex-col items-center justify-center rounded-[14px] bg-lego-yellow text-[#101827] shadow-[0_5px_0_0_#a88408]">
            <span className="text-[10px] font-semibold leading-none opacity-65">
              Set
            </span>
            <span className="mt-1 font-display text-[18px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
              {set.id}
            </span>
            <div className="mt-2 flex gap-1">
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className="size-1.5 rounded-full bg-[#101827]/25"
                />
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted-foreground">
              <span>{set.theme}</span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span>{set.year}</span>
              <span aria-hidden="true" className="text-white/20">
                ·
              </span>
              <span className="tabular-nums">
                {formatNumber(set.totalParts)} Teile
              </span>
            </div>
            <h2 className="mt-1 font-display text-[26px] font-semibold leading-[1.05] tracking-[-0.025em] text-foreground lg:text-[26px] xl:text-[31px]">
              {set.name}
            </h2>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 rounded-xl border border-white/[.07] bg-[#0b172a]/70 p-3 lg:w-[300px] lg:shrink-0 xl:w-[330px]">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-muted-foreground">
              <HugeiconsIcon
                icon={CheckListIcon}
                strokeWidth={2}
                className="size-3.5! text-lego-yellow"
              />
              Suchliste
            </span>
            {hasItems && (
              <span className="rounded-full bg-lego-yellow/15 px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-lego-yellow">
                {pickCount} {pickCount === 1 ? "Position" : "Positionen"}
              </span>
            )}
          </div>

          <p className="font-display text-[19px] font-semibold leading-tight tracking-[-0.01em] text-foreground tabular-nums">
            {hasItems ? (
              <>
                {pickedPieces}{" "}
                <span className="text-[13px] font-medium tracking-normal text-muted-foreground">
                  von {totalPieces} Teilen rausgesucht
                </span>
              </>
            ) : (
              "Noch nichts rausgesucht"
            )}
          </p>

          <StudProgress
            value={pickedPieces}
            max={hasItems ? totalPieces : 0}
            segments={18}
          />

          <div className="flex items-center justify-between gap-3 text-[11px] text-muted-foreground">
            <span className="tabular-nums">
              {hasItems
                ? `${donePositions} von ${pickCount} Positionen komplett`
                : "Teile markieren und hier abhaken."}
            </span>
            {hasItems && (
              <button
                type="button"
                onClick={onOpenList}
                className="shrink-0 rounded-sm font-medium text-lego-yellow outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/70"
              >
                Ansehen
              </button>
            )}
          </div>

          {showImageStatus && (
            <div className="flex items-center justify-between gap-2 border-t border-white/[.06] pt-2 text-[10.5px] text-muted-foreground">
              {progressActive ? (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Spinner className="size-3 shrink-0 text-lego-yellow" />
                  Bilder werden geladen
                  {imageProgress && imageProgress.total > 0
                    ? ` … ${imageProgress.done}/${imageProgress.total}`
                    : " …"}
                </span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <HugeiconsIcon
                      icon={ArrowReloadHorizontalIcon}
                      strokeWidth={2}
                      className="size-3.5! shrink-0 text-lego-yellow"
                    />
                    {failedImages > 0
                      ? `${failedImages} Bilder konnten nicht geladen werden`
                      : `${missingImages ? imagesPending : 0} Bilder fehlen noch`}
                  </span>
                  {onRetryImages && (
                    <button
                      type="button"
                      onClick={onRetryImages}
                      className="shrink-0 rounded-sm font-medium text-lego-yellow outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/70"
                    >
                      Erneut laden
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
