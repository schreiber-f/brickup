import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowReloadHorizontalIcon,
  Cancel01Icon,
  PlusSignIcon,
  SearchRemoveIcon,
} from "@hugeicons/core-free-icons";

import { AddSetDialog } from "@/components/part-finder/add-set-dialog";
import { FilterPanel } from "@/components/part-finder/filter-panel";
import { PartDetail } from "@/components/part-finder/part-detail";
import { PartFinderTopbar } from "@/components/part-finder/part-finder-topbar";
import { PartRow, PartTile } from "@/components/part-finder/part-tile";
import { PickListSheet } from "@/components/part-finder/pick-list-sheet";
import {
  ResultsToolbar,
  type FilterChipData,
} from "@/components/part-finder/results-toolbar";
import { SetBanner } from "@/components/part-finder/set-banner";
import { SetShelf } from "@/components/part-finder/set-shelf";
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
import { Spinner } from "@/components/ui/spinner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  displayCategory,
  makeSetCover,
  partColor,
  type LegoSet,
} from "@/data/lego";
import { useLibrary } from "@/hooks/use-library";
import { useMediaQuery } from "@/hooks/use-media-query";
import { usePartFilters } from "@/hooks/use-part-filters";

const EMPTY_SET: LegoSet = {
  id: "",
  name: "",
  year: 0,
  theme: "",
  totalParts: 0,
  parts: [],
  imageSrc: null,
  remoteImageUrl: null,
  status: "planned",
  addedAt: "",
  builtQuantity: 0,
  totalQuantity: 0,
  pickCount: 0,
  itemCount: 0,
  imagesPending: 0,
  cover: makeSetCover("empty"),
};

export function PartFinder() {
  const library = useLibrary();

  const [selectedId, setSelectedId] = React.useState("");
  const [addDialogOpen, setAddDialogOpen] = React.useState(false);
  const [pickSheetOpen, setPickSheetOpen] = React.useState(false);
  const [detailSheetOpen, setDetailSheetOpen] = React.useState(false);
  const [setSheetOpen, setSetSheetOpen] = React.useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);

  const searchRef = React.useRef<HTMLInputElement>(null);
  const resultsRef = React.useRef<HTMLDivElement>(null);
  const isWide = useMediaQuery("(min-width: 1280px)");

  const { currentSetBase, currentSetId } = library;

  const currentSet = React.useMemo<LegoSet>(() => {
    if (!currentSetBase) return EMPTY_SET;
    return {
      ...currentSetBase,
      parts:
        library.partsSetId === currentSetBase.id ? library.parts : [],
    };
  }, [currentSetBase, library.parts, library.partsSetId]);

  const partsReady =
    Boolean(currentSetBase) && library.partsSetId === currentSetBase?.id;

  const {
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
  } = usePartFilters(currentSet);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      const searchShortcut =
        (event.key === "/" && !typing) ||
        ((event.metaKey || event.ctrlKey) &&
          event.key.toLocaleLowerCase("de-DE") === "k");

      if (searchShortcut) {
        event.preventDefault();
        // Solange ein Dialog offen ist, bleibt der Fokus im Dialog.
        if (document.querySelector('[role="dialog"]')) return;
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }

      if (
        event.key === "Escape" &&
        target === searchRef.current &&
        query.length > 0
      ) {
        event.preventDefault();
        setQuery("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [query, setQuery]);

  // Beim Set-Wechsel Suche, Filter und offene Detailansichten zurücksetzen
  React.useEffect(() => {
    resetForSet();
    setSelectedId("");
    setDetailSheetOpen(false);
    setFilterSheetOpen(false);
  }, [currentSetId, resetForSet]);

  const resultIds = results.map((entry) => entry.part.id).join("|");

  React.useEffect(() => {
    if (!resultIds) return;
    const ids = resultIds.split("|");
    if (!ids.includes(selectedId)) {
      setSelectedId(ids[0]);
    }
  }, [resultIds, selectedId]);

  React.useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [
    currentSetId,
    query,
    colorIds,
    categories,
    status,
    spareOnly,
    listedOnly,
    sort,
    view,
  ]);

  const selectedPart =
    currentSet.parts.find((part) => part.id === selectedId) ??
    currentSet.parts[0] ??
    null;
  const selectedColor = selectedPart ? partColor(selectedPart) : null;

  const hasSearch = query.trim().length > 0;
  const showEmpty = results.length === 0;
  const emptyResetLabel =
    hasSearch && activeFilterCount > 0
      ? "Suche und Filter zurücksetzen"
      : hasSearch
        ? "Suche leeren"
        : "Filter zurücksetzen";

  const colorNameById = (colorId: string) =>
    currentSet.parts.find((part) => part.colorId === colorId)?.colorName ??
    colorId;

  const chips: FilterChipData[] = [];
  if (hasSearch) {
    chips.push({
      key: "query",
      label: `Suche: „${query.trim()}“`,
      onRemove: () => {
        setQuery("");
        searchRef.current?.focus();
      },
    });
  }
  for (const id of colorIds) {
    chips.push({
      key: `color-${id}`,
      label: colorNameById(id),
      onRemove: () => toggleColor(id),
    });
  }
  for (const category of categories) {
    chips.push({
      key: `category-${category}`,
      label: displayCategory(category),
      onRemove: () => toggleCategory(category),
    });
  }
  if (status !== "all") {
    chips.push({
      key: "status",
      label: status === "open" ? "Offen" : "Fertig",
      onRemove: () => setStatus("all"),
    });
  }
  if (spareOnly) {
    chips.push({
      key: "spare",
      label: "Nur Ersatzteile",
      onRemove: () => setSpareOnly(false),
    });
  }
  if (listedOnly) {
    chips.push({
      key: "listed",
      label: "Nur auf der Suchliste",
      onRemove: () => setListedOnly(false),
    });
  }

  const focusSearch = React.useCallback(() => {
    window.setTimeout(() => {
      searchRef.current?.focus();
      searchRef.current?.select();
    }, 60);
  }, []);

  const handleSelectSet = (nextSetId: string) => {
    setSetSheetOpen(false);
    if (nextSetId !== library.currentSetId) {
      library.selectSet(nextSetId);
    }
  };

  const handleSelectPart = (partId: string) => {
    setSelectedId(partId);
    if (!isWide) setDetailSheetOpen(true);
  };

  const handleFindParts = () => {
    setPickSheetOpen(false);
    focusSearch();
  };

  const openAddDialog = () => {
    setSetSheetOpen(false);
    setAddDialogOpen(true);
  };

  const filterPanelProps = {
    set: currentSet,
    selectedColorIds: colorIds,
    selectedCategories: categories,
    status,
    spareOnly,
    listedOnly,
    activeFilterCount,
    onToggleColor: toggleColor,
    onToggleCategory: toggleCategory,
    onClearCategories: clearCategories,
    onStatusChange: setStatus,
    onToggleSpareOnly: () => setSpareOnly((value) => !value),
    onToggleListedOnly: () => setListedOnly((value) => !value),
    onReset: resetFilters,
  };

  const detailProps =
    selectedPart && selectedColor
      ? {
          part: selectedPart,
          color: selectedColor,
          picked: selectedPart.picked,
          wasListed: selectedPart.listed,
          onAddToList: () => library.addToList(selectedPart.id),
          onRemoveFromList: () => library.removeFromList(selectedPart.id),
          onSetPicked: (value: number) =>
            library.setPicked(selectedPart.id, value),
        }
      : null;

  const currentProgress = currentSetBase
    ? library.imageProgress[currentSetBase.id] ?? null
    : null;

  const shelf = (
    <SetShelf
      sets={library.sets}
      currentSetId={currentSetId}
      demoMode={library.demoMode}
      onSelectSet={handleSelectSet}
      onAddSet={openAddDialog}
    />
  );

  return (
    <TooltipProvider delay={220}>
      <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
        <aside className="hidden w-[240px] shrink-0 border-r border-sidebar-border bg-sidebar lg:flex">
          {shelf}
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <PartFinderTopbar
            setId={currentSetBase?.id ?? null}
            pickCount={library.pickSummary.count}
            query={query}
            onQueryChange={setQuery}
            onOpenPickList={() => setPickSheetOpen(true)}
            onOpenSets={() => setSetSheetOpen(true)}
            searchRef={searchRef}
          />

          {library.error && (
            <div
              role="alert"
              className="mx-4 mt-3 flex shrink-0 items-start justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-[12px] text-foreground lg:mx-6"
            >
              <span className="flex min-w-0 items-start gap-2">
                <HugeiconsIcon
                  icon={Alert02Icon}
                  strokeWidth={2}
                  className="mt-0.5 size-4! shrink-0 text-destructive"
                />
                <span className="break-words leading-relaxed">
                  {library.error}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void library.reload()}
                  className="rounded-md px-2 py-1 text-[11.5px] font-medium text-lego-yellow outline-none hover:bg-lego-yellow/10 focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  Erneut versuchen
                </button>
                <button
                  type="button"
                  aria-label="Fehlermeldung schließen"
                  onClick={library.clearError}
                  className="grid size-6 place-items-center rounded-md text-muted-foreground outline-none hover:bg-white/[.07] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    strokeWidth={2}
                    className="size-3.5!"
                  />
                </button>
              </span>
            </div>
          )}

          {library.setsLoading ? (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-[12.5px] text-muted-foreground">
              <Spinner className="size-6 text-lego-yellow" />
              Sammlung wird geladen …
            </div>
          ) : !currentSetBase ? (
            <Empty className="m-4 flex-1 rounded-2xl border border-dashed border-line bg-panel/50 lg:m-6">
              <EmptyHeader>
                <EmptyMedia
                  variant="icon"
                  className="size-12 rounded-xl bg-lego-yellow text-[#101827] shadow-[0_3px_0_0_#a88408]"
                >
                  <HugeiconsIcon
                    icon={PlusSignIcon}
                    strokeWidth={2.2}
                    className="size-5.5!"
                  />
                </EmptyMedia>
                <EmptyTitle className="font-display text-[22px]">
                  Deine Sammlung ist noch leer
                </EmptyTitle>
                <EmptyDescription className="max-w-[420px] text-[12.5px] leading-relaxed">
                  Suche über Rebrickable nach Sets und füge sie hinzu. BrickUp
                  lädt Teile, Minifiguren und Bilder automatisch herunter und
                  speichert alles lokal in deiner Sammlung.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  variant="lego"
                  onClick={() => setAddDialogOpen(true)}
                  className="h-10 rounded-lg px-4 text-[13px] font-semibold"
                >
                  <HugeiconsIcon
                    icon={PlusSignIcon}
                    data-icon="inline-start"
                    strokeWidth={2.2}
                  />
                  Set hinzufügen
                </Button>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {library.demoMode
                    ? "Demo-Modus: Im Browser stehen Beispiel-Sets bereit. In der Desktop-App wird die Rebrickable-API abgefragt."
                    : "Die Suche läuft über das Rust-Backend und die Rebrickable-API."}
                </p>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="scroll-slim flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 lg:px-6 lg:pb-5 lg:pt-5 xl:overflow-hidden">
              <SetBanner
                set={currentSet}
                pickCount={library.pickSummary.count}
                pickedPieces={library.pickSummary.pickedPieces}
                totalPieces={library.pickSummary.totalPieces}
                donePositions={library.pickSummary.donePositions}
                imagesPending={currentSetBase.imagesPending}
                imageProgress={currentProgress}
                onRetryImages={() => {
                  if (currentSetBase) {
                    void library.refreshSetImages(currentSetBase.id);
                  }
                }}
                onOpenList={() => setPickSheetOpen(true)}
              />

              <div className="flex min-h-0 flex-1 items-stretch gap-4">
                <div className="scroll-slim hidden w-[212px] shrink-0 lg:block xl:overflow-y-auto">
                  <FilterPanel {...filterPanelProps} />
                </div>

                <section
                  aria-label="Teileliste"
                  className="flex min-h-0 min-w-0 flex-1 flex-col gap-3"
                >
                  {!partsReady ? (
                    <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-panel/50 text-[12.5px] text-muted-foreground">
                      <Spinner className="size-6 text-lego-yellow" />
                      Teile werden geladen …
                    </div>
                  ) : (
                    <>
                      <ResultsToolbar
                        resultCount={results.length}
                        totalCount={currentSet.parts.length}
                        sort={sort}
                        onSortChange={setSort}
                        view={view}
                        onViewChange={setView}
                        activeFilterCount={activeFilterCount}
                        onOpenFilters={() => setFilterSheetOpen(true)}
                        chips={chips}
                        hasActiveFilters={activeFilterCount > 0}
                        onResetFilters={resetFilters}
                      />

                      <div
                        ref={resultsRef}
                        className="scroll-slim min-h-0 flex-1 xl:overflow-y-auto xl:pr-1.5"
                      >
                        {showEmpty ? (
                          <Empty className="min-h-[320px] rounded-2xl border border-dashed border-line bg-panel/60 py-10">
                            <EmptyHeader>
                              <EmptyMedia
                                variant="icon"
                                className="size-11 rounded-xl bg-white/[.05] text-lego-yellow"
                              >
                                <HugeiconsIcon
                                  icon={SearchRemoveIcon}
                                  strokeWidth={1.7}
                                  className="size-5!"
                                />
                              </EmptyMedia>
                              <EmptyTitle className="font-display text-[19px]">
                                Keine Position gefunden
                              </EmptyTitle>
                              <EmptyDescription className="max-w-[330px] text-[12.5px] leading-relaxed">
                                {hasSearch ? (
                                  <>
                                    Für{" "}
                                    <span className="font-medium text-foreground">
                                      „{query.trim()}“
                                    </span>{" "}
                                    gibt es mit diesen Filtern keinen Treffer.
                                    Ändere den Suchbegriff oder setze die Filter
                                    zurück.
                                  </>
                                ) : (
                                  "Mit diesen Filtern bleibt keine Position übrig. Setze die Filter zurück, um wieder alle Teile zu sehen."
                                )}
                              </EmptyDescription>
                            </EmptyHeader>
                            <EmptyContent className="flex-row flex-wrap justify-center gap-2">
                              <Button
                                variant="lego"
                                onClick={resetAll}
                                className="h-9 rounded-lg px-3.5 text-[12px] font-semibold"
                              >
                                <HugeiconsIcon
                                  icon={ArrowReloadHorizontalIcon}
                                  data-icon="inline-start"
                                  strokeWidth={2}
                                />
                                {emptyResetLabel}
                              </Button>
                              {hasSearch && activeFilterCount > 0 && (
                                <Button
                                  variant="outline"
                                  onClick={() => setQuery("")}
                                  className="h-9 rounded-lg border-line bg-panel px-3.5 text-[12px]"
                                >
                                  Nur Suche leeren
                                </Button>
                              )}
                            </EmptyContent>
                          </Empty>
                        ) : view === "grid" ? (
                          <div className="grid grid-cols-[repeat(auto-fill,minmax(142px,1fr))] gap-3 pb-1">
                            {results.map((entry) => (
                              <PartTile
                                key={entry.part.id}
                                part={entry.part}
                                color={entry.color}
                                total={entry.total}
                                picked={entry.picked}
                                selected={entry.part.id === selectedPart?.id}
                                listed={entry.listed}
                                onSelect={handleSelectPart}
                                onToggleList={library.toggleListItem}
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2 pb-1">
                            {results.map((entry) => (
                              <PartRow
                                key={entry.part.id}
                                part={entry.part}
                                color={entry.color}
                                total={entry.total}
                                picked={entry.picked}
                                selected={entry.part.id === selectedPart?.id}
                                listed={entry.listed}
                                onSelect={handleSelectPart}
                                onToggleList={library.toggleListItem}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </section>

                {partsReady && !showEmpty && detailProps && (
                  <aside
                    aria-label="Teil-Details"
                    className="scroll-slim hidden w-[316px] shrink-0 xl:block xl:overflow-y-auto"
                  >
                    <div className="rounded-2xl border border-line bg-panel">
                      <PartDetail {...detailProps} />
                    </div>
                  </aside>
                )}
              </div>
            </div>
          )}
        </main>

        <Sheet open={setSheetOpen} onOpenChange={setSetSheetOpen}>
          <SheetContent
            side="left"
            className="w-[292px] gap-0 border-sidebar-border bg-sidebar p-0 sm:max-w-[292px]"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Set auswählen</SheetTitle>
              <SheetDescription>
                Wähle ein Set aus deiner Sammlung oder füge ein neues hinzu.
              </SheetDescription>
            </SheetHeader>
            {shelf}
          </SheetContent>
        </Sheet>

        <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
          <SheetContent
            side="left"
            className="flex w-[300px] flex-col gap-0 border-sidebar-border bg-panel p-0 sm:max-w-[300px]"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Filter</SheetTitle>
              <SheetDescription>
                Teile nach Farbe, Kategorie, Raussuchstatus und weiteren
                Kriterien eingrenzen.
              </SheetDescription>
            </SheetHeader>
            <div className="scroll-slim min-h-0 flex-1 overflow-y-auto p-2 pt-10">
              <FilterPanel
                {...filterPanelProps}
                className="rounded-xl border-0 bg-transparent"
              />
            </div>
            <SheetFooter className="border-t border-line/80 p-4">
              <Button
                variant="lego"
                onClick={() => setFilterSheetOpen(false)}
                className="h-10 w-full rounded-lg text-[13px] font-semibold"
              >
                {results.length}{" "}
                {results.length === 1 ? "Position" : "Positionen"} anzeigen
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        {selectedPart && selectedColor && detailProps && (
          <Sheet open={detailSheetOpen} onOpenChange={setDetailSheetOpen}>
            <SheetContent
              side="right"
              className="scroll-slim w-full gap-0 overflow-y-auto border-line bg-panel p-0 sm:max-w-[380px]"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>{selectedPart.name}</SheetTitle>
                <SheetDescription>
                  Details und Raussuchen für {selectedPart.name} in{" "}
                  {selectedColor.name}.
                </SheetDescription>
              </SheetHeader>
              <PartDetail {...detailProps} />
            </SheetContent>
          </Sheet>
        )}

        <PickListSheet
          open={pickSheetOpen}
          onOpenChange={setPickSheetOpen}
          set={currentSet}
          entries={library.pickEntries}
          summary={library.pickSummary}
          onSetPicked={library.setPicked}
          onRemove={library.removeFromList}
          onClear={library.clearList}
          onFindParts={handleFindParts}
        />

        <AddSetDialog
          open={addDialogOpen}
          onOpenChange={setAddDialogOpen}
          apiKeyConfigured={library.apiKeyConfigured}
          demoMode={library.demoMode}
          existingIds={library.sets.map((set) => set.id)}
          onAdded={async (setNum) => {
            await library.addSet(setNum);
          }}
        />
      </div>
    </TooltipProvider>
  );
}
