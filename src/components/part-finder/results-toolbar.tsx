import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  FilterHorizontalIcon,
  GridViewIcon,
  ListViewIcon,
  Sorting01Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  SORT_ITEMS,
  type SortMode,
  type ViewMode,
} from "@/lib/lego-search";

export interface FilterChipData {
  key: string;
  label: string;
  onRemove: () => void;
}

const viewToggleClass =
  "size-9 rounded-lg border-line bg-panel px-0 text-foreground/70 aria-pressed:border-lego-yellow aria-pressed:bg-lego-yellow aria-pressed:text-[#101827]";

interface ResultsToolbarProps {
  resultCount: number;
  totalCount: number;
  sort: SortMode;
  onSortChange: (sort: SortMode) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  chips: FilterChipData[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Filter ${label} entfernen`}
      className="inline-flex h-6 max-w-full items-center gap-1 rounded-full border border-line bg-panel pl-2.5 pr-1.5 text-[11px] text-foreground/85 outline-none transition-colors hover:border-white/20 hover:bg-raised focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      <span className="truncate">{label}</span>
      <HugeiconsIcon
        icon={Cancel01Icon}
        strokeWidth={2}
        className="size-3! shrink-0 text-muted-foreground"
      />
    </button>
  );
}

export function ResultsToolbar({
  resultCount,
  totalCount,
  sort,
  onSortChange,
  view,
  onViewChange,
  activeFilterCount,
  onOpenFilters,
  chips,
  hasActiveFilters,
  onResetFilters,
}: ResultsToolbarProps) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <Button
          variant="outline"
          onClick={onOpenFilters}
          className="h-9 rounded-lg border-line bg-panel px-3 text-[12px] lg:hidden"
        >
          <HugeiconsIcon
            icon={FilterHorizontalIcon}
            data-icon="inline-start"
            strokeWidth={2}
          />
          Filter
          {activeFilterCount > 0 && (
            <span className="ml-0.5 grid size-4.5 place-items-center rounded-full bg-lego-yellow text-[10px] font-semibold tabular-nums text-[#101827]">
              {activeFilterCount}
            </span>
          )}
        </Button>

        <div aria-live="polite" className="flex items-baseline gap-2">
          <h2 className="font-display text-[19px] font-semibold leading-none tracking-[-0.015em] text-foreground">
            {resultCount} {resultCount === 1 ? "Position" : "Positionen"}
          </h2>
          {resultCount !== totalCount && (
            <span className="text-[11.5px] tabular-nums text-muted-foreground">
              von {totalCount}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Select
            items={SORT_ITEMS}
            value={sort}
            onValueChange={(value) => {
              if (value === "recommended" || value === "quantity" || value === "name") {
                onSortChange(value);
              }
            }}
          >
            <SelectTrigger
              aria-label="Sortierung"
              className="h-9 w-[172px] rounded-lg border-line bg-panel px-2.5 text-[12px] sm:w-[186px]"
            >
              <HugeiconsIcon
                icon={Sorting01Icon}
                strokeWidth={1.9}
                className="size-3.5! text-muted-foreground"
              />
              <SelectValue />
            </SelectTrigger>
            <SelectContent
              align="end"
              alignItemWithTrigger={false}
              className="border border-line/80"
            >
              <SelectGroup>
                {SORT_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <ToggleGroup
            value={[view]}
            onValueChange={(value) => {
              const next = value[0];
              if (next === "grid" || next === "list") onViewChange(next);
            }}
            variant="outline"
            spacing={2}
            aria-label="Ansicht"
            className="hidden rounded-lg sm:flex"
          >
            <ToggleGroupItem
              value="grid"
              aria-label="Kachelansicht"
              className={viewToggleClass}
            >
              <HugeiconsIcon icon={GridViewIcon} strokeWidth={1.9} />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="list"
              aria-label="Listenansicht"
              className={viewToggleClass}
            >
              <HugeiconsIcon icon={ListViewIcon} strokeWidth={1.9} />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="-mt-0.5 flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <FilterChip
              key={chip.key}
              label={chip.label}
              onRemove={chip.onRemove}
            />
          ))}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="ml-1 rounded-sm text-[11px] text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Filter zurücksetzen
            </button>
          )}
        </div>
      )}
    </>
  );
}
