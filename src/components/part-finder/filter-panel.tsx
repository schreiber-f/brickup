import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookmarkCheck02Icon,
  FilterHorizontalIcon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  displayCategory,
  partColor,
  type LegoSet,
  type PartCategory,
  type PartColor,
} from "@/data/lego";
import type { PickStatus } from "@/lib/lego-search";
import { cn } from "@/lib/utils";

interface FilterPanelProps {
  set: LegoSet;
  selectedColorIds: string[];
  selectedCategories: PartCategory[];
  status: PickStatus;
  spareOnly: boolean;
  listedOnly: boolean;
  activeFilterCount: number;
  onToggleColor: (colorId: string) => void;
  onToggleCategory: (category: PartCategory) => void;
  onClearCategories: () => void;
  onStatusChange: (status: PickStatus) => void;
  onToggleSpareOnly: () => void;
  onToggleListedOnly: () => void;
  onReset: () => void;
  className?: string;
}

const STATUS_OPTIONS: {
  value: PickStatus;
  label: string;
  done?: boolean;
}[] = [
  { value: "all", label: "Alle" },
  { value: "open", label: "Offen" },
  { value: "done", label: "Fertig", done: true },
];

function swatchBackground(hex: string, transparent?: boolean) {
  if (transparent) {
    return `linear-gradient(135deg, ${hex} 0 42%, #ffffff 42% 58%, ${hex} 58% 100%)`;
  }
  return hex;
}

const categoryButtonClass =
  "flex h-6 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-[12.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";

const extraButtonClass =
  "inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg border px-1.5 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60";

export function FilterPanel({
  set,
  selectedColorIds,
  selectedCategories,
  status,
  spareOnly,
  listedOnly,
  activeFilterCount,
  onToggleColor,
  onToggleCategory,
  onClearCategories,
  onStatusChange,
  onToggleSpareOnly,
  onToggleListedOnly,
  onReset,
  className,
}: FilterPanelProps) {
  const colorMap = new Map<string, PartColor>();
  for (const part of set.parts) {
    if (!colorMap.has(part.colorId)) {
      colorMap.set(part.colorId, partColor(part));
    }
  }
  const colors = Array.from(colorMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "de"),
  );
  const selectedColors = selectedColorIds
    .map((id) => colorMap.get(id))
    .filter((color): color is PartColor => Boolean(color));
  const colorCaption =
    selectedColors.length === 0
      ? "Alle Farben"
      : selectedColors.length <= 2
        ? selectedColors.map((color) => color.name).join(", ")
        : `${selectedColors.length} Farben gewählt`;

  const categoryMap = new Map<string, number>();
  for (const part of set.parts) {
    categoryMap.set(part.category, (categoryMap.get(part.category) ?? 0) + 1);
  }
  const categoryCounts = Array.from(categoryMap, ([name, count]) => ({
    name,
    label: displayCategory(name),
    count,
  })).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, "de"),
  );
  const allCategoriesActive = selectedCategories.length === 0;

  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl border border-line bg-panel",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <HugeiconsIcon
            icon={FilterHorizontalIcon}
            strokeWidth={1.9}
            className="size-4 text-lego-yellow"
          />
          <h2 className="font-display text-[15px] font-semibold tracking-[-0.01em]">
            Filter
          </h2>
          {activeFilterCount > 0 && (
            <span className="grid size-4.5 place-items-center rounded-full bg-lego-yellow text-[10px] font-semibold tabular-nums text-[#101827]">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="-mr-2 h-6 px-2 text-[11px] text-lego-yellow hover:bg-lego-yellow/10 hover:text-lego-yellow"
          >
            Zurücksetzen
          </Button>
        )}
      </div>

      <Separator className="bg-white/[.07]" />

      <div className="flex flex-col gap-2.5 p-3.5 pb-3 pt-2.5">
        <section className="flex flex-col gap-1.5" aria-labelledby="filter-color">
          <div className="flex items-center justify-between">
            <h3
              id="filter-color"
              className="text-[11.5px] font-medium text-muted-foreground"
            >
              Farbe
            </h3>
            <span className="text-[11px] text-muted-foreground/70">
              {colors.length} Farben
            </span>
          </div>

          <div className="scroll-slim grid max-h-[124px] grid-cols-7 gap-x-0.5 gap-y-1.5 overflow-y-auto pr-1">
            {colors.map((color) => {
              const id = color.id;
              const active = selectedColorIds.includes(id);
              const lightColor =
                color.transparent ||
                /weiß|white|gelb|yellow|beige|tan|hell/i.test(color.name);

              return (
                <button
                  key={id}
                  type="button"
                  title={color.name}
                  aria-label={`Farbe ${color.name}`}
                  aria-pressed={active}
                  onClick={() => onToggleColor(id)}
                  className={cn(
                    "group/swatch grid size-6 place-items-center rounded-full outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-panel",
                    active
                      ? "ring-2 ring-lego-yellow ring-offset-2 ring-offset-panel"
                      : "hover:ring-1 hover:ring-white/35 hover:ring-offset-2 hover:ring-offset-panel",
                  )}
                >
                  <span
                    className={cn(
                      "size-5 rounded-full border shadow-[inset_0_1px_1px_rgba(255,255,255,0.28)]",
                      lightColor ? "border-black/25" : "border-black/20",
                    )}
                    style={{
                      background: swatchBackground(
                        color.hex,
                        color.transparent,
                      ),
                    }}
                  />
                </button>
              );
            })}
          </div>

          <p
            className={cn(
              "truncate text-[11px]",
              selectedColors.length > 0
                ? "text-foreground/90"
                : "text-muted-foreground",
            )}
          >
            {colorCaption}
          </p>
        </section>

        <Separator className="bg-white/[.07]" />

        <section
          className="flex flex-col gap-0.5"
          aria-labelledby="filter-category"
        >
          <h3
            id="filter-category"
            className="mb-1 text-[11.5px] font-medium text-muted-foreground"
          >
            Kategorie
          </h3>

          <div className="scroll-slim flex max-h-[206px] flex-col gap-0.5 overflow-y-auto pr-1">
            <button
              type="button"
              aria-pressed={allCategoriesActive}
              onClick={onClearCategories}
              className={cn(
                categoryButtonClass,
                allCategoriesActive
                  ? "bg-lego-yellow font-semibold text-[#101827]"
                  : "text-foreground/80 hover:bg-white/[.05] hover:text-foreground",
              )}
            >
              <span className="truncate">Alle Kategorien</span>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  allCategoriesActive
                    ? "text-[#101827]/65"
                    : "text-muted-foreground",
                )}
              >
                {set.parts.length}
              </span>
            </button>

            {categoryCounts.map((entry) => {
              const active = selectedCategories.includes(entry.name);

              return (
                <button
                  key={entry.name}
                  type="button"
                  title={entry.label}
                  aria-pressed={active}
                  onClick={() => onToggleCategory(entry.name)}
                  className={cn(
                    categoryButtonClass,
                    "shrink-0",
                    active
                      ? "bg-lego-yellow font-semibold text-[#101827]"
                      : "text-foreground/80 hover:bg-white/[.05] hover:text-foreground",
                  )}
                >
                  <span className="truncate">{entry.label}</span>
                  <span
                    className={cn(
                      "text-[11px] tabular-nums",
                      active ? "text-[#101827]/65" : "text-muted-foreground",
                    )}
                  >
                    {entry.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <Separator className="bg-white/[.07]" />

        <section className="flex flex-col gap-1.5" aria-labelledby="filter-status">
          <h3
            id="filter-status"
            className="text-[11.5px] font-medium text-muted-foreground"
          >
            Raussuchstatus
          </h3>

          <ToggleGroup
            value={[status]}
            onValueChange={(value) => {
              const next = value[0];
              if (STATUS_OPTIONS.some((option) => option.value === next)) {
                onStatusChange(next as PickStatus);
              }
            }}
            variant="outline"
            spacing={2}
            className="grid w-full grid-cols-3"
          >
            {STATUS_OPTIONS.map((option) => (
              <ToggleGroupItem
                key={option.value}
                value={option.value}
                className="h-7 w-full rounded-lg px-1 text-[11px] aria-pressed:border-lego-yellow aria-pressed:bg-lego-yellow aria-pressed:text-[#101827]"
              >
                {option.done && (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    strokeWidth={2.2}
                    className="size-3!"
                  />
                )}
                {option.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </section>

        <Separator className="bg-white/[.07]" />

        <section className="flex flex-col gap-1.5" aria-labelledby="filter-more">
          <h3
            id="filter-more"
            className="text-[11.5px] font-medium text-muted-foreground"
          >
            Weitere Filter
          </h3>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={spareOnly}
              title="Nur Teile mit Ersatzteilen anzeigen"
              onClick={onToggleSpareOnly}
              className={cn(
                extraButtonClass,
                spareOnly
                  ? "border-lego-yellow bg-lego-yellow font-semibold text-[#101827]"
                  : "border-line bg-transparent text-foreground/75 hover:bg-white/[.05] hover:text-foreground",
              )}
            >
              <HugeiconsIcon
                icon={PlusSignIcon}
                strokeWidth={2.2}
                className="size-3!"
              />
              Ersatzteile
            </button>
            <button
              type="button"
              aria-pressed={listedOnly}
              title="Nur Teile anzeigen, die auf der Suchliste stehen"
              onClick={onToggleListedOnly}
              className={cn(
                extraButtonClass,
                listedOnly
                  ? "border-lego-yellow bg-lego-yellow font-semibold text-[#101827]"
                  : "border-line bg-transparent text-foreground/75 hover:bg-white/[.05] hover:text-foreground",
              )}
            >
              <HugeiconsIcon
                icon={BookmarkCheck02Icon}
                strokeWidth={2}
                className="size-3!"
              />
              Suchliste
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
