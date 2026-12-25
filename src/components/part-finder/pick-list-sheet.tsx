import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookmarkAdd02Icon,
  Cancel01Icon,
  CheckListIcon,
  Delete02Icon,
  MinusSignIcon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  LegoSet,
  PickEntry,
  PickSummary,
} from "@/data/lego";
import { cn } from "@/lib/utils";

import { ColorDot, PartThumb } from "./part-tile";
import { StudProgress } from "./stud-progress";

interface PickListSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  set: LegoSet;
  entries: PickEntry[];
  summary: PickSummary;
  onSetPicked: (partId: string, value: number) => void;
  onRemove: (partId: string) => void;
  onClear: () => void;
  onFindParts: () => void;
}

export function PickListSheet({
  open,
  onOpenChange,
  set,
  entries,
  summary,
  onSetPicked,
  onRemove,
  onClear,
  onFindParts,
}: PickListSheetProps) {
  const totalPieces = summary.totalPieces;
  const pickedPieces = summary.pickedPieces;
  const donePositions = summary.donePositions;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-line bg-panel p-0 sm:max-w-[440px]"
      >
        <SheetHeader className="border-b border-line/80 p-5 pr-14">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-lego-yellow text-[#101827] shadow-[0_3px_0_0_#a88408]">
              <HugeiconsIcon
                icon={CheckListIcon}
                strokeWidth={2.1}
                className="size-5!"
              />
            </div>
            <div className="min-w-0">
              <SheetTitle className="font-display text-[23px] font-semibold leading-none tracking-[-0.02em] text-foreground">
                Suchliste
              </SheetTitle>
              <SheetDescription className="mt-1.5 truncate text-[12px] text-muted-foreground">
                {set.id} · {set.name}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {entries.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <Empty className="border-0">
              <EmptyHeader>
                <EmptyMedia
                  variant="icon"
                  className="size-11 rounded-xl bg-white/[.05] text-lego-yellow"
                >
                  <HugeiconsIcon
                    icon={BookmarkAdd02Icon}
                    strokeWidth={1.8}
                    className="size-5!"
                  />
                </EmptyMedia>
                <EmptyTitle className="font-display text-[18px]">
                  Noch nichts auf der Suchliste
                </EmptyTitle>
                <EmptyDescription className="max-w-[280px] text-[12.5px] leading-relaxed">
                  Markiere Teile mit dem Lesezeichen. Dann kannst du sie hier
                  gesammelt raussuchen und abhaken.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="lego"
                  onClick={onFindParts}
                  className="h-9 rounded-lg px-4 text-[12.5px] font-semibold"
                >
                  Teile finden
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        ) : (
          <div className="scroll-slim flex-1 overflow-y-auto p-4">
            <p className="mb-3 text-[11.5px] text-muted-foreground">
              Hake jedes Teil ab, sobald du es aus dem Kasten genommen hast.
            </p>

            <div className="flex flex-col gap-2.5">
              {entries.map(({ part, color, total, picked }) => {
                const complete = picked >= total;
                const itemLabel = `${part.name} (${color.name})`;

                return (
                  <div
                    key={part.id}
                    className={cn(
                      "rounded-xl border p-2.5 transition-colors",
                      complete
                        ? "border-success/25 bg-success/[.06]"
                        : "border-line bg-raised",
                    )}
                  >
                    <div className="flex gap-3">
                      <PartThumb
                        part={part}
                        color={color}
                        className="size-[58px] rounded-lg"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-foreground">
                              {part.name}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              <ColorDot color={color} />
                              <span className="truncate">{color.name}</span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate tabular-nums">
                                {part.elementId ?? part.partNum}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`${itemLabel} von der Suchliste entfernen`}
                            onClick={() => onRemove(part.id)}
                            className="-mr-0.5 -mt-0.5 grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-white/[.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                          >
                            <HugeiconsIcon
                              icon={Cancel01Icon}
                              strokeWidth={2}
                              className="size-3.5!"
                            />
                          </button>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="icon-sm"
                              aria-label={`${itemLabel}: ein Teil weniger rausgesucht`}
                              disabled={picked <= 0}
                              onClick={() => onSetPicked(part.id, picked - 1)}
                              className="size-7 rounded-md border-line bg-panel"
                            >
                              <HugeiconsIcon
                                icon={MinusSignIcon}
                                strokeWidth={2}
                              />
                            </Button>
                            <span className="min-w-[54px] text-center text-[12px] tabular-nums">
                              <span
                                className={cn(
                                  "font-semibold",
                                  complete
                                    ? "text-success"
                                    : "text-foreground",
                                )}
                              >
                                {picked}
                              </span>
                              <span className="text-muted-foreground">
                                {" "}
                                / {total}
                              </span>
                            </span>
                            <Button
                              variant="outline"
                              size="icon-sm"
                              aria-label={`${itemLabel}: ein Teil mehr rausgesucht`}
                              disabled={picked >= total}
                              onClick={() => onSetPicked(part.id, picked + 1)}
                              className="size-7 rounded-md border-line bg-panel"
                            >
                              <HugeiconsIcon
                                icon={PlusSignIcon}
                                strokeWidth={2}
                              />
                            </Button>
                          </div>

                          <button
                            type="button"
                            aria-pressed={complete}
                            aria-label={
                              complete
                                ? `${itemLabel}: Raussuchstatus zurücksetzen`
                                : `${itemLabel}: alle ${total} als rausgesucht markieren`
                            }
                            onClick={() =>
                              onSetPicked(part.id, complete ? 0 : total)
                            }
                            className={cn(
                              "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
                              complete
                                ? "border-success/35 bg-success/15 text-success hover:bg-success/20"
                                : "border-line text-muted-foreground hover:border-lego-yellow/50 hover:text-foreground",
                            )}
                          >
                            <HugeiconsIcon
                              icon={complete ? Tick02Icon : CheckListIcon}
                              strokeWidth={2.2}
                              className="size-3.5!"
                            />
                            {complete ? "Gefunden" : "Alle"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {entries.length > 0 && (
          <SheetFooter className="gap-3 border-t border-line/80 p-4">
            <div>
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="font-medium tabular-nums text-foreground">
                  {pickedPieces} von {totalPieces} Teilen rausgesucht
                </span>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {donePositions} / {summary.count} Positionen
                </span>
              </div>
              <StudProgress
                value={pickedPieces}
                max={totalPieces}
                segments={16}
                className="mt-2.5"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={onClear}
                className="h-9 px-2.5 text-[12px] text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <HugeiconsIcon
                  icon={Delete02Icon}
                  data-icon="inline-start"
                  strokeWidth={2}
                />
                Liste leeren
              </Button>
              <Button
                variant="lego"
                onClick={() => onOpenChange(false)}
                className="ml-auto h-9 rounded-lg px-4 text-[12.5px] font-semibold"
              >
                Fertig
              </Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
