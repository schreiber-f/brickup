import * as React from "react";

import {
  partColor,
  partTotal,
  type ImageProgress,
  type LegoSet,
  type Part,
  type PickEntry,
  type PickSummary,
} from "@/data/lego";
import { backend, errorMessage, type PickTarget } from "@/services/backend";

export interface ImageProgressState {
  total: number;
  done: number;
  failed: number;
  finished: boolean;
}

function pickTarget(part: Part, setId: string): PickTarget {
  return { setId, partNum: part.partNum, colorId: part.colorId };
}

export function useLibrary() {
  const [sets, setSets] = React.useState<LegoSet[]>([]);
  const [currentSetId, setCurrentSetId] = React.useState<string | null>(null);
  const [parts, setParts] = React.useState<Part[]>([]);
  const [partsSetId, setPartsSetId] = React.useState<string | null>(null);
  const [setsLoading, setSetsLoading] = React.useState(true);
  const [partsLoading, setPartsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [apiKeyConfigured, setApiKeyConfigured] = React.useState(true);
  const [imageProgress, setImageProgress] = React.useState<
    Record<string, ImageProgressState>
  >({});
  const [partsRefreshToken, setPartsRefreshToken] = React.useState(0);

  const currentSetIdRef = React.useRef<string | null>(null);
  const partsRef = React.useRef<Part[]>([]);
  const partsSetIdRef = React.useRef<string | null>(null);
  const partsRequestRef = React.useRef(0);
  const queueRef = React.useRef<Promise<void>>(Promise.resolve());

  const loadParts = React.useCallback(async (setId: string, showSpinner: boolean) => {
    const requestId = ++partsRequestRef.current;
    if (showSpinner) {
      setPartsLoading(true);
      partsSetIdRef.current = null;
      setPartsSetId(null);
      partsRef.current = [];
      setParts([]);
    }

    try {
      const fresh = await backend.getSetParts(setId);
      if (requestId !== partsRequestRef.current || currentSetIdRef.current !== setId) {
        return;
      }
      partsRef.current = fresh;
      setParts(fresh);
      partsSetIdRef.current = setId;
      setPartsSetId(setId);
    } catch (caught) {
      if (requestId === partsRequestRef.current) {
        setError(errorMessage(caught));
      }
    } finally {
      if (requestId === partsRequestRef.current) {
        setPartsLoading(false);
      }
    }
  }, []);

  // Erste Datenladung: Sets und API-Status
  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [list, apiOk] = await Promise.all([
          backend.listSets(),
          backend.getApiStatus().catch(() => true),
        ]);
        if (cancelled) return;
        setSets(list);
        setApiKeyConfigured(apiOk);
        const first = list[0]?.id ?? null;
        currentSetIdRef.current = first;
        setCurrentSetId((previous) => previous ?? first);
      } catch (caught) {
        if (!cancelled) setError(errorMessage(caught));
      } finally {
        if (!cancelled) setSetsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Teile laden, sobald ein anderes Set aktiv ist
  React.useEffect(() => {
    if (!currentSetId) {
      partsRequestRef.current += 1;
      partsRef.current = [];
      partsSetIdRef.current = null;
      setParts([]);
      setPartsSetId(null);
      setPartsLoading(false);
      return;
    }
    void loadParts(currentSetId, true);
  }, [currentSetId, loadParts]);

  // Teile still neu laden (z. B. nachdem Bilder im Hintergrund fertig sind)
  React.useEffect(() => {
    if (partsRefreshToken === 0 || !currentSetIdRef.current) return;
    void loadParts(currentSetIdRef.current, false);
  }, [partsRefreshToken, loadParts]);

  // Fortschritt der Bild-Hintergrundtasks empfangen
  React.useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;

    void backend
      .subscribeImageProgress((progress: ImageProgress) => {
        if (disposed) return;

        setImageProgress((previous) => ({
          ...previous,
          [progress.setNum]: {
            total: progress.total,
            done: progress.done,
            failed: progress.failed,
            finished: progress.finished,
          },
        }));

        setSets((previous) =>
          previous.map((set) =>
            set.id === progress.setNum
              ? { ...set, imagesPending: Math.max(0, progress.total - progress.done) }
              : set,
          ),
        );

        if (progress.finished) {
          void (async () => {
            // Erst laufende Suchlisten-Änderungen abschließen, damit das Neuladen
            // keine gerade erst gesetzten Haken wieder überschreibt.
            await queueRef.current.catch(() => {});
            try {
              const list = await backend.listSets();
              if (!disposed) setSets(list);
            } catch {
              // Der Fortschritt bleibt sichtbar; ein späterer Reload korrigiert die Werte.
            }
            if (
              !disposed &&
              currentSetIdRef.current === progress.setNum &&
              partsSetIdRef.current === progress.setNum
            ) {
              setPartsRefreshToken((token) => token + 1);
            }
          })();
        }
      })
      .then((stop) => {
        if (disposed) stop();
        else unlisten = stop;
      })
      .catch(() => {
        // Ohne Event-Unterstützung bleiben die Bilder trotzdem über die Remote-URL sichtbar.
      });

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  const refreshSets = React.useCallback(async () => {
    try {
      const list = await backend.listSets();
      setSets(list);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, []);

  const reload = React.useCallback(async () => {
    setSetsLoading(true);
    setError(null);
    try {
      const [list, apiOk] = await Promise.all([
        backend.listSets(),
        backend.getApiStatus().catch(() => true),
      ]);
      setSets(list);
      setApiKeyConfigured(apiOk);

      let nextId = currentSetIdRef.current;
      if (!nextId || !list.some((set) => set.id === nextId)) {
        nextId = list[0]?.id ?? null;
      }
      if (nextId !== currentSetIdRef.current) {
        currentSetIdRef.current = nextId;
        setCurrentSetId(nextId);
      } else if (nextId) {
        await loadParts(nextId, true);
      } else {
        partsRef.current = [];
        partsSetIdRef.current = null;
        setParts([]);
        setPartsSetId(null);
      }
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSetsLoading(false);
    }
  }, [loadParts]);

  const applyLocal = React.useCallback(
    (setId: string, updater: (current: Part[]) => Part[]) => {
      if (currentSetIdRef.current !== setId) return;
      const next = updater(partsRef.current);
      partsRef.current = next;
      setParts(next);

      const pickCount = next.filter((part) => part.listed).length;
      const builtQuantity = next.reduce((sum, part) => sum + part.picked, 0);
      const totalQuantity = next.reduce((sum, part) => sum + partTotal(part), 0);
      setSets((previous) =>
        previous.map((set) =>
          set.id === setId
            ? { ...set, pickCount, builtQuantity, totalQuantity }
            : set,
        ),
      );
    },
    [],
  );

  const enqueue = React.useCallback(
    (setId: string, task: () => Promise<void>) => {
      queueRef.current = queueRef.current.then(task, task).catch((caught) => {
        setError(errorMessage(caught));
        void refreshSets();
        if (currentSetIdRef.current === setId) {
          setPartsRefreshToken((token) => token + 1);
        }
      });
    },
    [refreshSets],
  );

  const toggleListItem = React.useCallback(
    (partId: string) => {
      const setId = currentSetIdRef.current;
      const part = partsRef.current.find((item) => item.id === partId);
      if (!setId || !part) return;

      const listed = !part.listed;
      applyLocal(setId, (current) =>
        current.map((item) =>
          item.id === partId
            ? { ...item, listed, picked: listed ? item.picked : 0 }
            : item,
        ),
      );
      enqueue(setId, () => backend.setPickListItem(pickTarget(part, setId), listed));
    },
    [applyLocal, enqueue],
  );

  const addToList = React.useCallback(
    (partId: string) => {
      const setId = currentSetIdRef.current;
      const part = partsRef.current.find((item) => item.id === partId);
      if (!setId || !part || part.listed) return;

      applyLocal(setId, (current) =>
        current.map((item) =>
          item.id === partId ? { ...item, listed: true } : item,
        ),
      );
      enqueue(setId, () => backend.setPickListItem(pickTarget(part, setId), true));
    },
    [applyLocal, enqueue],
  );

  const removeFromList = React.useCallback(
    (partId: string) => {
      const setId = currentSetIdRef.current;
      const part = partsRef.current.find((item) => item.id === partId);
      if (!setId || !part || !part.listed) return;

      applyLocal(setId, (current) =>
        current.map((item) =>
          item.id === partId ? { ...item, listed: false, picked: 0 } : item,
        ),
      );
      enqueue(setId, () => backend.removePickListItem(pickTarget(part, setId)));
    },
    [applyLocal, enqueue],
  );

  const setPicked = React.useCallback(
    (partId: string, quantity: number) => {
      const setId = currentSetIdRef.current;
      const part = partsRef.current.find((item) => item.id === partId);
      if (!setId || !part) return;

      const clamped = Math.max(0, Math.min(partTotal(part), Math.round(quantity)));
      applyLocal(setId, (current) =>
        current.map((item) =>
          item.id === partId ? { ...item, listed: true, picked: clamped } : item,
        ),
      );
      enqueue(setId, () =>
        backend.setPartPicked(pickTarget(part, setId), clamped),
      );
    },
    [applyLocal, enqueue],
  );

  const clearList = React.useCallback(() => {
    const setId = currentSetIdRef.current;
    if (!setId) return;

    applyLocal(setId, (current) =>
      current.map((item) => ({ ...item, listed: false, picked: 0 })),
    );
    enqueue(setId, () => backend.clearPickList(setId));
  }, [applyLocal, enqueue]);

  const selectSet = React.useCallback((setId: string) => {
    if (currentSetIdRef.current === setId) return;
    currentSetIdRef.current = setId;
    setCurrentSetId(setId);
    setError(null);
  }, []);

  const addSet = React.useCallback(async (setNum: string) => {
    const added = await backend.addSet(setNum);
    const list = await backend.listSets();
    setSets(list);
    currentSetIdRef.current = added.id;
    setCurrentSetId(added.id);
    setError(null);
    return added;
  }, []);

  const refreshSetImages = React.useCallback(async (setNum: string) => {
    setImageProgress((previous) => {
      const next = { ...previous };
      delete next[setNum];
      return next;
    });
    try {
      await backend.refreshSetImages(setNum);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }, []);

  const currentSetBase =
    sets.find((set) => set.id === currentSetId) ?? null;

  const { pickEntries, pickSummary } = React.useMemo(() => {
    const entries: PickEntry[] = parts
      .filter((part) => part.listed)
      .map((part) => ({
        part,
        color: partColor(part),
        total: partTotal(part),
        picked: part.picked,
      }));
    const summary: PickSummary = {
      count: entries.length,
      totalPieces: entries.reduce((sum, entry) => sum + entry.total, 0),
      pickedPieces: entries.reduce((sum, entry) => sum + entry.picked, 0),
      donePositions: entries.filter((entry) => entry.picked >= entry.total).length,
    };
    return { pickEntries: entries, pickSummary: summary };
  }, [parts]);

  return {
    sets,
    currentSetId,
    currentSetBase,
    parts,
    partsSetId,
    pickEntries,
    pickSummary,
    imageProgress,
    setsLoading,
    partsLoading,
    error,
    apiKeyConfigured,
    demoMode: backend.mode === "demo",
    selectSet,
    addSet,
    refreshSetImages,
    toggleListItem,
    addToList,
    removeFromList,
    setPicked,
    clearList,
    reload,
    clearError: () => setError(null),
  };
}
