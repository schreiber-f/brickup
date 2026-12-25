import { convertFileSrc, invoke, isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

import {
  dimensionsFromName,
  inferPartShape,
  makeSetCover,
  type ImageProgress,
  type LegoSet,
  type Part,
  type SetSearchResponse,
} from "@/data/lego";

import { demoBackend } from "./demo-backend";

export interface PickTarget {
  setId: string;
  partNum: string;
  colorId: string;
}

export interface SearchParams {
  query: string;
  page: number;
  pageSize: number;
  ordering: string;
}

export interface LibraryBackend {
  mode: "tauri" | "demo";
  listSets(): Promise<LegoSet[]>;
  getSetParts(setId: string): Promise<Part[]>;
  getApiStatus(): Promise<boolean>;
  searchSets(params: SearchParams): Promise<SetSearchResponse>;
  addSet(setNum: string): Promise<LegoSet>;
  refreshSetImages(setNum: string): Promise<void>;
  setPickListItem(target: PickTarget, listed: boolean): Promise<void>;
  setPartPicked(target: PickTarget, quantity: number): Promise<void>;
  removePickListItem(target: PickTarget): Promise<void>;
  clearPickList(setId: string): Promise<void>;
  subscribeImageProgress(
    handler: (progress: ImageProgress) => void,
  ): Promise<() => void>;
}

interface BackendSet {
  id: string;
  name: string;
  year: number;
  themeId: number;
  theme: string;
  totalParts: number;
  localImagePath: string | null;
  remoteImageUrl: string | null;
  status: string;
  addedAt: string;
  builtQuantity: number;
  totalQuantity: number;
  pickCount: number;
  itemCount: number;
  imagesPending: number;
}

interface BackendPart {
  id: string;
  partNum: string;
  name: string;
  elementId: string | null;
  categoryId: number;
  category: string;
  colorId: string;
  colorName: string;
  colorHex: string;
  colorTransparent: boolean;
  quantity: number;
  spare: number;
  picked: number;
  listed: boolean;
  localImagePath: string | null;
  remoteImageUrl: string | null;
}

function resolveImage(
  localPath: string | null,
  remoteUrl: string | null,
): string | null {
  if (localPath && isTauri()) {
    try {
      return convertFileSrc(localPath);
    } catch {
      return remoteUrl;
    }
  }
  return remoteUrl;
}

function mapPart(dto: BackendPart): Part {
  const shape = inferPartShape(dto.name, dto.category, dto.categoryId);
  const [w, d] = dimensionsFromName(dto.name);
  return {
    id: dto.id,
    name: dto.name,
    partNum: dto.partNum,
    elementId: dto.elementId,
    category: dto.category,
    categoryId: dto.categoryId,
    colorId: dto.colorId,
    colorName: dto.colorName,
    colorHex: dto.colorHex,
    colorTransparent: dto.colorTransparent,
    quantity: dto.quantity,
    spare: dto.spare,
    picked: dto.picked,
    listed: dto.listed,
    imageSrc: resolveImage(dto.localImagePath, dto.remoteImageUrl),
    remoteImageUrl: dto.remoteImageUrl,
    shape,
    w,
    d,
  };
}

function mapSet(dto: BackendSet): LegoSet {
  return {
    id: dto.id,
    name: dto.name,
    year: dto.year,
    theme: dto.theme,
    totalParts: dto.totalParts,
    parts: [],
    imageSrc: resolveImage(dto.localImagePath, dto.remoteImageUrl),
    remoteImageUrl: dto.remoteImageUrl,
    status: dto.status,
    addedAt: dto.addedAt,
    builtQuantity: dto.builtQuantity,
    totalQuantity: dto.totalQuantity,
    pickCount: dto.pickCount,
    itemCount: dto.itemCount,
    imagesPending: dto.imagesPending,
    cover: makeSetCover(dto.id),
  };
}

function colorIdAsNumber(colorId: string) {
  const parsed = Number(colorId);
  return Number.isFinite(parsed) ? parsed : 0;
}

const tauriBackend: LibraryBackend = {
  mode: "tauri",

  async listSets() {
    const sets = await invoke<BackendSet[]>("get_sets");
    return sets.map(mapSet);
  },

  async getSetParts(setId) {
    const parts = await invoke<BackendPart[]>("get_set_parts", {
      setNum: setId,
    });
    return parts.map(mapPart);
  },

  async getApiStatus() {
    return invoke<boolean>("get_api_status");
  },

  async searchSets(params) {
    const response = await invoke<SetSearchResponse>("search_sets", {
      query: params.query.trim() || null,
      page: params.page,
      pageSize: params.pageSize,
      ordering: params.ordering || null,
    });
    return response;
  },

  async addSet(setNum) {
    const set = await invoke<BackendSet>("add_set", { setNum });
    return mapSet(set);
  },

  async refreshSetImages(setNum) {
    await invoke("refresh_set_images", { setNum });
  },

  async setPickListItem(target, listed) {
    await invoke("set_pick_list_item", {
      setNum: target.setId,
      partNum: target.partNum,
      colorId: colorIdAsNumber(target.colorId),
      listed,
    });
  },

  async setPartPicked(target, quantity) {
    await invoke("set_part_picked", {
      setNum: target.setId,
      partNum: target.partNum,
      colorId: colorIdAsNumber(target.colorId),
      quantity: Math.round(quantity),
    });
  },

  async removePickListItem(target) {
    await invoke("remove_pick_list_item", {
      setNum: target.setId,
      partNum: target.partNum,
      colorId: colorIdAsNumber(target.colorId),
    });
  },

  async clearPickList(setId) {
    await invoke("clear_pick_list", { setNum: setId });
  },

  async subscribeImageProgress(handler) {
    const unlisten = await listen<ImageProgress>("image-progress", (event) => {
      if (event.payload?.setNum) handler(event.payload);
    });
    return unlisten;
  },
};

export const backend: LibraryBackend = isTauri() ? tauriBackend : demoBackend;
export const isDemoMode = backend.mode === "demo";

export function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Unbekannter Fehler.";
}
