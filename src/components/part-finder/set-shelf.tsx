import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookmarkCheck02Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";

import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { formatNumber, type LegoSet } from "@/data/lego";
import { cn } from "@/lib/utils";

import { PartRender } from "./part-render";
import { SetCover } from "./set-cover";

interface SetShelfProps {
  sets: LegoSet[];
  currentSetId: string | null;
  demoMode?: boolean;
  onSelectSet: (setId: string) => void;
  onAddSet: () => void;
}

export function SetShelf({
  sets,
  currentSetId,
  demoMode = false,
  onSelectSet,
  onAddSet,
}: SetShelfProps) {
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-5 pt-5">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-[#11233c] shadow-[0_4px_12px_-6px_rgba(0,0,0,0.8)]">
          <PartRender
            shape="brick"
            color="#f5c51d"
            w={2}
            d={2}
            className="size-9"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-display text-[22px] font-bold leading-none tracking-[-0.03em] text-foreground">
              BrickUp
            </p>
            {demoMode && (
              <span
                title="Im Browser werden Beispieldaten angezeigt. Die Desktop-App nutzt SQLite und die Rebrickable-API."
                className="rounded-full border border-lego-yellow/40 bg-lego-yellow/10 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-lego-yellow"
              >
                Demo
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Teilefinder für deine Sets
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between px-5 pb-2">
        <h2 className="text-[11.5px] font-medium text-muted-foreground">
          Meine Sets
        </h2>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-white/[.06] px-2 py-0.5 text-[10.5px] font-medium tabular-nums text-muted-foreground">
            {sets.length}
          </span>
          <button
            type="button"
            onClick={onAddSet}
            title="Set über Rebrickable hinzufügen"
            aria-label="Set hinzufügen"
            className="grid size-6 place-items-center rounded-lg bg-lego-yellow text-[#101827] outline-none transition-colors hover:bg-[#ffd633] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
          >
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2.4} className="size-3.5!" />
          </button>
        </div>
      </div>

      <nav
        aria-label="Sets"
        className="scroll-slim flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3"
      >
        {sets.length === 0 && (
          <p className="px-2 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
            Noch keine Sets in deiner Sammlung. Füge dein erstes Set über
            Rebrickable hinzu.
          </p>
        )}

        {sets.map((set) => {
          const active = set.id === currentSetId;
          const listCount = set.pickCount;

          return (
            <button
              key={set.id}
              type="button"
              onClick={() => onSelectSet(set.id)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-xl border p-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/70",
                active
                  ? "border-lego-yellow/50 bg-[#142742] shadow-[inset_3px_0_0_0_var(--lego-yellow)]"
                  : "border-transparent hover:border-white/[.08] hover:bg-white/[.04]",
              )}
            >
              <div className="relative shrink-0">
                <SetCover set={set} />
                {set.imagesPending > 0 ? (
                  <span
                    title="Bilder werden im Hintergrund geladen"
                    className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full border border-sidebar bg-[#0b1526] text-lego-yellow"
                  >
                    <Spinner className="size-3" />
                  </span>
                ) : (
                  listCount > 0 && (
                    <span
                      title={`${listCount} auf der Suchliste`}
                      className="absolute -right-1.5 -top-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center gap-0.5 rounded-full border border-sidebar bg-lego-yellow px-1 text-[9.5px] font-bold tabular-nums text-[#101827]"
                    >
                      <HugeiconsIcon
                        icon={BookmarkCheck02Icon}
                        strokeWidth={2.4}
                        className="size-2.5!"
                      />
                      {listCount}
                    </span>
                  )
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "line-clamp-2 text-[12.5px] font-medium leading-snug",
                    active
                      ? "text-foreground"
                      : "text-foreground/80 group-hover:text-foreground",
                  )}
                >
                  {set.name}
                </p>
                <p className="mt-1 truncate text-[10.5px] tabular-nums text-muted-foreground">
                  {set.id} · {formatNumber(set.totalParts)} Teile
                </p>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/[.07] p-4">
        <button
          type="button"
          onClick={onAddSet}
          className="mb-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-lego-yellow/40 bg-lego-yellow/10 text-[12px] font-semibold text-lego-yellow outline-none transition-colors hover:bg-lego-yellow hover:text-[#101827] focus-visible:ring-2 focus-visible:ring-ring/70"
        >
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2.4} className="size-3.5!" />
          Set hinzufügen
        </button>
        <div className="flex flex-col gap-2 rounded-xl border border-white/[.06] bg-white/[.025] px-3 py-2.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Teile suchen</span>
            <Kbd className="bg-white/[.07] text-foreground/80">/</Kbd>
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Suche leeren</span>
            <Kbd className="bg-white/[.07] text-foreground/80">Esc</Kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
