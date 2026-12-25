import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowReloadHorizontalIcon,
  CheckmarkCircle02Icon,
  PlusSignIcon,
  Search01Icon,
  SearchRemoveIcon,
  Sorting01Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  formatNumber,
  makeSetCover,
  type SetSearchResult,
} from "@/data/lego";
import { backend, errorMessage } from "@/services/backend";

import { PartRender } from "./part-render";

const PAGE_SIZE = 12;

const ORDERING_ITEMS = [
  { value: "relevance", label: "Relevanz" },
  { value: "-year", label: "Neueste zuerst" },
  { value: "-num_parts", label: "Meiste Teile" },
  { value: "name", label: "Name A–Z" },
];

interface AddSetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiKeyConfigured: boolean;
  demoMode: boolean;
  existingIds: string[];
  onAdded: (setNum: string) => Promise<void>;
}

function ResultImage({ result }: { result: SetSearchResult }) {
  const [failed, setFailed] = React.useState(false);
  const cover = React.useMemo(() => makeSetCover(result.id), [result.id]);

  return (
    <div
      aria-hidden="true"
      className="grid h-[52px] w-[66px] shrink-0 place-items-center overflow-hidden rounded-lg border border-black/20 shadow-sm sm:h-[58px] sm:w-[78px]"
      style={{
        background: `linear-gradient(145deg, ${cover.from}, ${cover.to})`,
      }}
    >
      {result.imageUrl && !failed ? (
        <img
          src={result.imageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <PartRender
          shape={cover.shape}
          color={cover.color}
          w={2}
          d={2}
          className="size-full p-2"
        />
      )}
    </div>
  );
}

export function AddSetDialog({
  open,
  onOpenChange,
  apiKeyConfigured,
  demoMode,
  existingIds,
  onAdded,
}: AddSetDialogProps) {
  const [query, setQuery] = React.useState("");
  const [ordering, setOrdering] = React.useState("relevance");
  const [results, setResults] = React.useState<SetSearchResult[]>([]);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [addingId, setAddingId] = React.useState<string | null>(null);
  const [addError, setAddError] = React.useState<string | null>(null);
  const [addedIds, setAddedIds] = React.useState<string[]>([]);
  const [retryToken, setRetryToken] = React.useState(0);

  const requestRef = React.useRef(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  // Suche mit kurzem Debounce, sobald der Dialog offen ist
  React.useEffect(() => {
    if (!open) return;
    if (!apiKeyConfigured) {
      setLoading(false);
      setResults([]);
      setTotal(0);
      setError(null);
      return;
    }

    const requestId = ++requestRef.current;
    setLoading(true);
    setError(null);
    setAddError(null);

    const timer = window.setTimeout(
      async () => {
        try {
          const response = await backend.searchSets({
            query,
            page: 1,
            pageSize: PAGE_SIZE,
            ordering,
          });
          if (requestId !== requestRef.current) return;
          setResults(response.results);
          setTotal(response.count);
          setPage(1);
        } catch (caught) {
          if (requestId !== requestRef.current) return;
          setError(errorMessage(caught));
          setResults([]);
          setTotal(0);
        } finally {
          if (requestId === requestRef.current) setLoading(false);
        }
      },
      query.trim().length > 0 ? 380 : 100,
    );

    return () => window.clearTimeout(timer);
  }, [open, query, ordering, apiKeyConfigured, retryToken]);

  React.useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  const existingSet = React.useMemo(() => new Set(existingIds), [existingIds]);
  const addedSet = React.useMemo(() => new Set(addedIds), [addedIds]);

  const handleLoadMore = async () => {
    if (loadingMore || loading) return;
    const nextPage = page + 1;
    const requestId = ++requestRef.current;
    setLoadingMore(true);
    setError(null);
    try {
      const response = await backend.searchSets({
        query,
        page: nextPage,
        pageSize: PAGE_SIZE,
        ordering,
      });
      if (requestId !== requestRef.current) return;
      setResults((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        return [
          ...previous,
          ...response.results.filter((item) => !seen.has(item.id)),
        ];
      });
      setTotal(response.count);
      setPage(nextPage);
    } catch (caught) {
      if (requestId === requestRef.current) setError(errorMessage(caught));
    } finally {
      if (requestId === requestRef.current) setLoadingMore(false);
    }
  };

  const handleAdd = async (result: SetSearchResult) => {
    if (addingId) return;
    setAddingId(result.id);
    setAddError(null);
    try {
      await onAdded(result.id);
      setAddedIds((previous) =>
        previous.includes(result.id) ? previous : [...previous, result.id],
      );
      setResults((previous) =>
        previous.map((item) =>
          item.id === result.id ? { ...item, alreadyAdded: true } : item,
        ),
      );
    } catch (caught) {
      setAddError(errorMessage(caught));
    } finally {
      setAddingId(null);
    }
  };

  const hasQuery = query.trim().length > 0;
  const canLoadMore = results.length < total;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(88dvh,780px)] w-full flex-col gap-0 overflow-hidden border border-line bg-panel p-0 text-foreground sm:max-w-[760px]">
        <DialogHeader className="shrink-0 border-b border-line/80 p-5 pr-12">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-lego-yellow text-[#101827] shadow-[0_3px_0_0_#a88408]">
              <HugeiconsIcon
                icon={Search01Icon}
                strokeWidth={2.1}
                className="size-5!"
              />
            </div>
            <div className="min-w-0">
              <DialogTitle className="font-display text-[22px] font-semibold leading-none tracking-[-0.02em] text-foreground">
                Set hinzufügen
              </DialogTitle>
              <DialogDescription className="mt-1.5 text-[12px] leading-snug text-muted-foreground">
                Suche über Rebrickable nach einem Set. Teile und Bilder werden
                beim Hinzufügen automatisch importiert.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {demoMode && (
          <div className="shrink-0 border-b border-line/60 bg-lego-yellow/[.07] px-4 py-2 text-[11px] leading-relaxed text-foreground/80">
            <span className="font-semibold text-lego-yellow">Demo-Modus:</span>{" "}
            Im Browser werden Beispiel-Sets angezeigt. In der Desktop-App kommt
            die Suche live aus der Rebrickable-API.
          </div>
        )}

        {!apiKeyConfigured && (
          <div
            role="alert"
            className="mx-4 mt-4 flex shrink-0 items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-[12px] leading-relaxed text-foreground"
          >
            <HugeiconsIcon
              icon={Alert02Icon}
              strokeWidth={2}
              className="mt-0.5 size-4! shrink-0 text-destructive"
            />
            <div>
              <p className="font-semibold">Kein Rebrickable-API-Key gefunden</p>
              <p className="mt-1 text-muted-foreground">
                Lege im Ordner <code className="text-foreground">src-tauri</code>{" "}
                eine Datei <code className="text-foreground">.env</code> mit{" "}
                <code className="text-foreground">
                  REBRICKABLE_API_KEY=dein_key
                </code>{" "}
                an und starte die App neu. Deinen Key bekommst du kostenlos auf
                rebrickable.com.
              </p>
            </div>
          </div>
        )}

        <div className="flex shrink-0 flex-col gap-2.5 border-b border-line/70 p-4 sm:flex-row sm:items-center">
          <InputGroup className="h-10 flex-1 rounded-xl border-line bg-raised transition-colors focus-within:border-lego-yellow/70">
            <InputGroupAddon
              align="inline-start"
              className="pl-3 text-muted-foreground"
            >
              <HugeiconsIcon
                icon={Search01Icon}
                strokeWidth={2}
                className="size-4!"
              />
            </InputGroupAddon>
            <InputGroupInput
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              disabled={!apiKeyConfigured}
              placeholder="Set-Name oder Nummer, z. B. 10305-1 …"
              aria-label="Sets bei Rebrickable suchen"
              className="text-[13px] placeholder:text-muted-foreground/75 [&::-webkit-search-cancel-button]:hidden"
            />
            {hasQuery && (
              <InputGroupAddon align="inline-end" className="pr-2">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="Suche leeren"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="size-7 rounded-lg text-muted-foreground hover:bg-white/[.08] hover:text-foreground"
                >
                  <HugeiconsIcon icon={SearchRemoveIcon} strokeWidth={2} />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>

          <Select
            items={ORDERING_ITEMS}
            value={ordering}
            onValueChange={(value) => {
              if (
                typeof value === "string" &&
                ORDERING_ITEMS.some((item) => item.value === value)
              ) {
                setOrdering(value);
              }
            }}
          >
            <SelectTrigger
              aria-label="Sortierung der Set-Suche"
              className="h-10 w-full rounded-xl border-line bg-raised px-2.5 text-[12px] sm:w-[180px]"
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
                {ORDERING_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="scroll-slim min-h-[260px] flex-1 overflow-y-auto p-4">
          {!apiKeyConfigured ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-2 text-center text-[12px] text-muted-foreground">
              <HugeiconsIcon
                icon={Alert02Icon}
                strokeWidth={1.7}
                className="size-7! text-muted-foreground/60"
              />
              <p>Die Set-Suche braucht einen Rebrickable-API-Key.</p>
            </div>
          ) : loading && results.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-[12.5px] text-muted-foreground">
              <Spinner className="size-6 text-lego-yellow" />
              Sets werden gesucht …
            </div>
          ) : error && results.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 px-4 text-center">
              <div className="grid size-11 place-items-center rounded-xl bg-destructive/10 text-destructive">
                <HugeiconsIcon
                  icon={Alert02Icon}
                  strokeWidth={1.9}
                  className="size-5!"
                />
              </div>
              <p className="font-display text-[17px] font-semibold text-foreground">
                Suche fehlgeschlagen
              </p>
              <p className="max-w-[420px] text-[12px] leading-relaxed text-muted-foreground">
                {error}
              </p>
              <Button
                variant="outline"
                onClick={() => setRetryToken((token) => token + 1)}
                className="mt-1 h-9 rounded-lg border-line bg-panel px-3.5 text-[12px]"
              >
                <HugeiconsIcon
                  icon={ArrowReloadHorizontalIcon}
                  data-icon="inline-start"
                  strokeWidth={2}
                />
                Erneut versuchen
              </Button>
            </div>
          ) : results.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 px-4 text-center">
              <div className="grid size-11 place-items-center rounded-xl bg-white/[.05] text-lego-yellow">
                <HugeiconsIcon
                  icon={SearchRemoveIcon}
                  strokeWidth={1.7}
                  className="size-5!"
                />
              </div>
              <p className="font-display text-[18px] font-semibold text-foreground">
                Keine Sets gefunden
              </p>
              <p className="max-w-[360px] text-[12px] leading-relaxed text-muted-foreground">
                {hasQuery
                  ? `Für „${query.trim()}“ gibt es keinen Treffer. Prüfe die Set-Nummer oder versuche einen anderen Namen.`
                  : "Es wurden keine Sets geliefert. Versuche es gleich noch einmal."}
              </p>
            </div>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="mb-3 rounded-lg border border-destructive/35 bg-destructive/10 px-3 py-2 text-[11.5px] text-foreground"
                >
                  {error}
                </div>
              )}

              <ul className="flex flex-col gap-2">
                {results.map((result) => {
                  const alreadyAdded =
                    result.alreadyAdded ||
                    existingSet.has(result.id) ||
                    addedSet.has(result.id);
                  const adding = addingId === result.id;

                  return (
                    <li
                      key={result.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-raised/70 p-2.5"
                    >
                      <ResultImage result={result} />

                      <div className="min-w-[140px] flex-1">
                        <p className="line-clamp-2 text-[12.5px] font-medium leading-snug text-foreground">
                          {result.name}
                        </p>
                        <p className="mt-1 text-[10.5px] leading-snug tabular-nums text-muted-foreground">
                          {result.id} · {result.year || "—"} ·{" "}
                          {result.theme || "Unbekanntes Thema"} ·{" "}
                          {formatNumber(result.totalParts)} Teile
                        </p>
                      </div>

                      <Button
                        size="sm"
                        variant={alreadyAdded ? "outline" : "lego"}
                        disabled={
                          alreadyAdded || adding || addingId !== null
                        }
                        onClick={() => void handleAdd(result)}
                        className={
                          alreadyAdded
                            ? "ml-auto h-8 shrink-0 rounded-lg border-line bg-panel px-2 text-[11px] text-muted-foreground sm:px-2.5"
                            : "ml-auto h-8 shrink-0 rounded-lg px-2 text-[11px] font-semibold sm:px-2.5"
                        }
                      >
                        {adding ? (
                          <Spinner className="size-3.5" />
                        ) : (
                          <HugeiconsIcon
                            icon={
                              alreadyAdded
                                ? CheckmarkCircle02Icon
                                : PlusSignIcon
                            }
                            data-icon="inline-start"
                            strokeWidth={2.2}
                            className="size-3.5!"
                          />
                        )}
                        {alreadyAdded
                          ? "In Sammlung"
                          : adding
                            ? "Lädt …"
                            : "Hinzufügen"}
                      </Button>
                    </li>
                  );
                })}
              </ul>

              {canLoadMore && (
                <div className="mt-3 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => void handleLoadMore()}
                    disabled={loadingMore}
                    className="h-9 rounded-lg border-line bg-panel px-3.5 text-[12px]"
                  >
                    {loadingMore && (
                      <Spinner className="size-3.5 text-lego-yellow" />
                    )}
                    Mehr laden ({results.length} von {formatNumber(total)})
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        {addError && (
          <div
            role="alert"
            className="mx-4 mb-3 flex shrink-0 items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11.5px] leading-relaxed text-foreground"
          >
            <HugeiconsIcon
              icon={Alert02Icon}
              strokeWidth={2}
              className="mt-0.5 size-3.5! shrink-0 text-destructive"
            />
            <span>
              <span className="font-semibold">
                Set konnte nicht hinzugefügt werden:{" "}
              </span>
              {addError}
            </span>
          </div>
        )}

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line/80 px-4 py-3">
          <p
            aria-live="polite"
            className="truncate text-[11px] tabular-nums text-muted-foreground"
          >
            {apiKeyConfigured && total > 0
              ? `${formatNumber(total)} ${total === 1 ? "Set" : "Sets"} gefunden`
              : "\u00a0"}
          </p>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-9 shrink-0 rounded-lg border-line bg-panel px-4 text-[12px]"
          >
            Fertig
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
