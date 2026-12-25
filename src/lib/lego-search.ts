import {
  displayCategory,
  partColor,
  partTotal,
  type LegoSet,
  type Part,
  type PartCategory,
  type PartColor,
} from "@/data/lego";

export type PickStatus = "all" | "open" | "done";
export type SortMode = "recommended" | "quantity" | "name";
export type ViewMode = "grid" | "list";

export interface PartFilterState {
  query: string;
  colorIds: string[];
  categories: PartCategory[];
  status: PickStatus;
  spareOnly: boolean;
  listedOnly: boolean;
}

export interface DecoratedPart {
  part: Part;
  color: PartColor;
  total: number;
  picked: number;
  listed: boolean;
  index: number;
}

export const SORT_ITEMS: { label: string; value: SortMode }[] = [
  { label: "Empfohlen", value: "recommended" },
  { label: "Menge: viel zuerst", value: "quantity" },
  { label: "Name: A–Z", value: "name" },
];

/**
 * Macht die Suche unabhängig von Groß- und Kleinschreibung sowie von
 * Umlautschreibweisen: "Schrägstein" und "schraegstein" finden dasselbe.
 */
export function normalizeSearchText(value: string) {
  return value
    .toLocaleLowerCase("de-DE")
    .normalize("NFC")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

export function matchesPartQuery(part: Part, normalizedQuery: string) {
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const haystack = normalizeSearchText(
    `${part.name} ${part.partNum} ${part.elementId ?? ""} ${part.colorName} ${part.category} ${displayCategory(part.category)}`,
  );
  const compact = haystack.replace(/\s+/g, "");

  return tokens.every(
    (token) =>
      haystack.includes(token) || compact.includes(token.replace(/\s+/g, "")),
  );
}

export function scorePartMatch(part: Part, normalizedQuery: string) {
  const partNum = normalizeSearchText(part.partNum);
  const elementId = normalizeSearchText(part.elementId ?? "");
  const name = normalizeSearchText(part.name);
  const compactName = name.replace(/\s+/g, "");
  const colorName = normalizeSearchText(part.colorName);
  const compactQuery = normalizedQuery.replace(/\s+/g, "");

  if (partNum === normalizedQuery || (elementId && elementId === normalizedQuery)) {
    return 0;
  }
  if (
    partNum.startsWith(normalizedQuery) ||
    (elementId && elementId.startsWith(normalizedQuery))
  ) {
    return 1;
  }
  if (
    name.startsWith(normalizedQuery) ||
    compactName.startsWith(compactQuery)
  ) {
    return 2;
  }
  if (colorName === normalizedQuery) return 3;
  if (name.includes(normalizedQuery) || compactName.includes(compactQuery)) {
    return 4;
  }
  if (colorName.includes(normalizedQuery)) return 5;
  return 6;
}

export function decorateParts(set: LegoSet): DecoratedPart[] {
  return set.parts.map((part, index) => ({
    part,
    color: partColor(part),
    total: partTotal(part),
    picked: part.picked,
    listed: part.listed,
    index,
  }));
}

export function countActiveFilters(filters: PartFilterState) {
  return (
    (filters.colorIds.length > 0 ? 1 : 0) +
    (filters.categories.length > 0 ? 1 : 0) +
    (filters.status !== "all" ? 1 : 0) +
    (filters.spareOnly ? 1 : 0) +
    (filters.listedOnly ? 1 : 0)
  );
}

export function filterAndSortParts(
  decorated: DecoratedPart[],
  filters: PartFilterState,
  sort: SortMode,
): DecoratedPart[] {
  const normalizedQuery = normalizeSearchText(filters.query.trim());

  const filtered = decorated.filter((entry) => {
    if (
      filters.colorIds.length > 0 &&
      !filters.colorIds.includes(entry.part.colorId)
    ) {
      return false;
    }
    if (
      filters.categories.length > 0 &&
      !filters.categories.includes(entry.part.category)
    ) {
      return false;
    }
    if (filters.status === "open" && entry.picked >= entry.total) return false;
    if (filters.status === "done" && entry.picked < entry.total) return false;
    if (filters.spareOnly && entry.part.spare <= 0) return false;
    if (filters.listedOnly && !entry.listed) return false;
    return matchesPartQuery(entry.part, normalizedQuery);
  });

  return filtered
    .map((entry) => ({
      ...entry,
      score: normalizedQuery
        ? scorePartMatch(entry.part, normalizedQuery)
        : 0,
    }))
    .sort((a, b) => {
      if (sort === "quantity") {
        return (
          b.total - a.total ||
          a.part.name.localeCompare(b.part.name, "de") ||
          a.color.name.localeCompare(b.color.name, "de")
        );
      }
      if (sort === "name") {
        return (
          a.part.name.localeCompare(b.part.name, "de") ||
          a.color.name.localeCompare(b.color.name, "de")
        );
      }
      return a.score - b.score || a.index - b.index;
    });
}
