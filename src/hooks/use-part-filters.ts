import * as React from "react";

import type { LegoSet, PartCategory } from "@/data/lego";
import {
  countActiveFilters,
  decorateParts,
  filterAndSortParts,
  type DecoratedPart,
  type PartFilterState,
  type PickStatus,
  type SortMode,
  type ViewMode,
} from "@/lib/lego-search";

export function usePartFilters(set: LegoSet) {
  const [query, setQuery] = React.useState("");
  const [colorIds, setColorIds] = React.useState<string[]>([]);
  const [categories, setCategories] = React.useState<PartCategory[]>([]);
  const [status, setStatus] = React.useState<PickStatus>("all");
  const [spareOnly, setSpareOnly] = React.useState(false);
  const [listedOnly, setListedOnly] = React.useState(false);
  const [sort, setSort] = React.useState<SortMode>("recommended");
  const [view, setView] = React.useState<ViewMode>("grid");

  const decorated = React.useMemo<DecoratedPart[]>(
    () => decorateParts(set),
    [set],
  );

  const filters = React.useMemo<PartFilterState>(
    () => ({
      query,
      colorIds,
      categories,
      status,
      spareOnly,
      listedOnly,
    }),
    [query, colorIds, categories, status, spareOnly, listedOnly],
  );

  const results = React.useMemo(
    () => filterAndSortParts(decorated, filters, sort),
    [decorated, filters, sort],
  );

  const activeFilterCount = React.useMemo(
    () => countActiveFilters(filters),
    [filters],
  );

  const toggleColor = React.useCallback((colorId: string) => {
    setColorIds((previous) =>
      previous.includes(colorId)
        ? previous.filter((id) => id !== colorId)
        : [...previous, colorId],
    );
  }, []);

  const toggleCategory = React.useCallback((category: PartCategory) => {
    setCategories((previous) =>
      previous.includes(category)
        ? previous.filter((item) => item !== category)
        : [...previous, category],
    );
  }, []);

  const clearCategories = React.useCallback(() => setCategories([]), []);

  const resetFilters = React.useCallback(() => {
    setColorIds([]);
    setCategories([]);
    setStatus("all");
    setSpareOnly(false);
    setListedOnly(false);
  }, []);

  const resetAll = React.useCallback(() => {
    setQuery("");
    resetFilters();
  }, [resetFilters]);

  const resetForSet = React.useCallback(() => {
    setQuery("");
    resetFilters();
    setSort("recommended");
  }, [resetFilters]);

  return {
    query,
    setQuery,
    colorIds,
    categories,
    status,
    spareOnly,
    listedOnly,
    sort,
    view,
    setStatus,
    setSpareOnly,
    setListedOnly,
    setSort,
    setView,
    toggleColor,
    toggleCategory,
    clearCategories,
    activeFilterCount,
    results,
    resetFilters,
    resetAll,
    resetForSet,
  };
}
