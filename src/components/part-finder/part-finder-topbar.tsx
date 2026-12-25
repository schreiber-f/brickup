import type { RefObject } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CheckListIcon,
  Menu01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

interface PartFinderTopbarProps {
  setId: string | null;
  pickCount: number;
  query: string;
  onQueryChange: (value: string) => void;
  onOpenPickList: () => void;
  onOpenSets: () => void;
  searchRef: RefObject<HTMLInputElement | null>;
}

export function PartFinderTopbar({
  setId,
  pickCount,
  query,
  onQueryChange,
  onOpenPickList,
  onOpenSets,
  searchRef,
}: PartFinderTopbarProps) {
  const hasQuery = query.length > 0;

  return (
    <header className="flex shrink-0 flex-col gap-3 border-b border-line/80 bg-background/95 px-4 py-3 lg:h-[72px] lg:flex-row lg:items-center lg:gap-5 lg:px-6 lg:py-0">
      <div className="flex items-center justify-between gap-3 lg:contents">
        <div className="flex min-w-0 items-center gap-2.5 lg:order-1 lg:shrink-0">
          <Button
            variant="outline"
            size="icon"
            aria-label="Set auswählen"
            onClick={onOpenSets}
            className="size-9 rounded-lg border-line bg-panel lg:hidden"
          >
            <HugeiconsIcon icon={Menu01Icon} strokeWidth={2} />
          </Button>

          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="font-display text-[22px] font-semibold leading-none tracking-[-0.025em] text-foreground lg:text-[25px]">
              Teilefinder
            </h1>
            {setId && (
              <span className="hidden items-center rounded-md border border-line bg-panel px-1.5 py-0.5 text-[10.5px] tabular-nums text-muted-foreground lg:inline-flex">
                {setId}
              </span>
            )}
          </div>
        </div>

        <Button
          variant="outline"
          onClick={onOpenPickList}
          className="h-9 shrink-0 gap-2 rounded-lg border-line bg-panel px-3 text-[12.5px] font-medium hover:bg-raised lg:order-3"
        >
          <HugeiconsIcon
            icon={CheckListIcon}
            strokeWidth={2}
            className="size-4! text-lego-yellow"
          />
          <span>Suchliste</span>
          <span
            className={cn(
              "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold tabular-nums",
              pickCount > 0
                ? "bg-lego-yellow text-[#101827]"
                : "bg-white/[.08] text-muted-foreground",
            )}
          >
            {pickCount}
          </span>
        </Button>
      </div>

      <div className="min-w-0 lg:order-2 lg:mx-auto lg:w-full lg:max-w-[540px]">
        <InputGroup className="h-10 rounded-xl border-line bg-panel transition-colors focus-within:border-lego-yellow/70">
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
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Teil, Farbe, Nummer oder Element-ID suchen …"
            aria-label="Teile durchsuchen"
            className="text-[13px] placeholder:text-muted-foreground/75 [&::-webkit-search-cancel-button]:hidden"
          />
          <InputGroupAddon align="inline-end" className="pr-2">
            {hasQuery ? (
              <InputGroupButton
                size="icon-xs"
                aria-label="Suche leeren"
                onClick={() => {
                  onQueryChange("");
                  searchRef.current?.focus();
                }}
                className="size-7 rounded-lg text-muted-foreground hover:bg-white/[.08] hover:text-foreground"
              >
                <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
              </InputGroupButton>
            ) : (
              <Kbd className="bg-white/[.07] text-foreground/70">/</Kbd>
            )}
          </InputGroupAddon>
        </InputGroup>
      </div>
    </header>
  );
}
