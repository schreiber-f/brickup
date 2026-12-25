import {
  dimensionsFromName,
  partTotal,
  type ImageProgress,
  type LegoSet,
  type Part,
  type PartColor,
  type PartShape,
  type SetSearchResponse,
  type SetSearchResult,
} from "@/data/lego";
import { normalizeSearchText } from "@/lib/lego-search";

type DemoColor = PartColor;

const DEMO_COLORS: Record<string, DemoColor> = {
  "medium-blue": { id: "medium-blue", name: "Mittelblau", hex: "#4C8FD9" },
  "dark-blue": { id: "dark-blue", name: "Dunkelblau", hex: "#1F4E8C" },
  yellow: { id: "yellow", name: "Gelb", hex: "#F5C51D" },
  red: { id: "red", name: "Rot", hex: "#C9342B" },
  "dark-red": { id: "dark-red", name: "Dunkelrot", hex: "#7E2329" },
  "light-gray": { id: "light-gray", name: "Hellgrau", hex: "#A7ADB0" },
  "dark-gray": { id: "dark-gray", name: "Dunkelgrau", hex: "#5A626B" },
  black: { id: "black", name: "Schwarz", hex: "#242A31" },
  white: { id: "white", name: "Weiß", hex: "#F3EFE7" },
  brown: { id: "brown", name: "Braun", hex: "#6E4528" },
  tan: { id: "tan", name: "Sandbeige", hex: "#D8C193" },
  green: { id: "green", name: "Grün", hex: "#2C7A4B" },
  "dark-green": { id: "dark-green", name: "Dunkelgrün", hex: "#1F5B3A" },
  "trans-yellow": {
    id: "trans-yellow",
    name: "Transparent-Gelb",
    hex: "#FFD84D",
    transparent: true,
  },
  "trans-blue": {
    id: "trans-blue",
    name: "Transparent-Hellblau",
    hex: "#7DD3FC",
    transparent: true,
  },
};

const SHAPE_CATEGORY: Record<PartShape, string> = {
  brick: "Steine",
  plate: "Platten",
  tile: "Fliesen",
  slope: "Schrägsteine",
  "round-brick": "Rundteile",
  "round-plate": "Rundteile",
  cone: "Rundteile",
  technic: "Sonderteile",
  head: "Figuren",
  plant: "Pflanzen",
};

function demoPart(
  partNum: string,
  name: string,
  colorId: string,
  elementId: string,
  quantity: number,
  shape: PartShape,
  spare = 0,
): Part {
  const color = DEMO_COLORS[colorId] ?? {
    id: colorId,
    name: colorId,
    hex: "#94A3B8",
  };
  const [w, d] = dimensionsFromName(name);

  return {
    id: `${partNum}:${colorId}`,
    name,
    partNum,
    elementId,
    category: SHAPE_CATEGORY[shape],
    colorId,
    colorName: color.name,
    colorHex: color.hex,
    colorTransparent: Boolean(color.transparent),
    quantity,
    spare,
    picked: 0,
    listed: false,
    imageSrc: null,
    remoteImageUrl: null,
    shape,
    w,
    d,
  };
}

const LION_CASTLE_IMAGE =
  "https://cdn.rebrickable.com/media/sets/10305-1/152495.jpg";
const CLONE_TROOPER_IMAGE =
  "https://cdn.rebrickable.com/media/sets/75372-1/133675.jpg";
const TYPEWRITER_IMAGE =
  "https://cdn.rebrickable.com/media/sets/21327-1/89136.jpg";

const LION_CASTLE_PARTS: Part[] = [
  demoPart("3001", "Stein 2 x 4", "medium-blue", "4211388", 8, "brick", 1),
  demoPart("3001", "Stein 2 x 4", "dark-gray", "4211064", 6, "brick"),
  demoPart("3003", "Stein 2 x 2", "tan", "4211385", 12, "brick"),
  demoPart("3003", "Stein 2 x 2", "dark-red", "4211386", 4, "brick"),
  demoPart("3004", "Stein 1 x 2", "yellow", "300424", 14, "brick"),
  demoPart("3004", "Stein 1 x 2", "light-gray", "4211387", 10, "brick"),
  demoPart("3010", "Stein 1 x 4", "dark-blue", "4211389", 6, "brick"),
  demoPart("3009", "Stein 1 x 6", "red", "300921", 4, "brick", 1),
  demoPart("3005", "Stein 1 x 1", "trans-yellow", "3005741", 2, "brick"),
  demoPart("3005", "Stein 1 x 1", "dark-blue", "4211384", 6, "brick"),
  demoPart("3004", "Stein 1 x 2", "dark-red", "4211391", 8, "brick"),
  demoPart("3005", "Stein 1 x 1", "white", "300501", 4, "brick"),
  demoPart("3020", "Platte 2 x 4", "dark-gray", "4211002", 10, "plate"),
  demoPart("3020", "Platte 2 x 4", "tan", "4211382", 8, "plate"),
  demoPart("3021", "Platte 2 x 3", "medium-blue", "4211383", 4, "plate"),
  demoPart("3022", "Platte 2 x 2", "light-gray", "4211381", 12, "plate"),
  demoPart("3710", "Platte 1 x 4", "brown", "4211257", 6, "plate"),
  demoPart("3023", "Platte 1 x 2", "black", "302326", 16, "plate", 1),
  demoPart("3024", "Platte 1 x 1", "trans-blue", "302401", 4, "plate"),
  demoPart("3068", "Fliese 2 x 2", "tan", "4211380", 8, "tile"),
  demoPart("3069", "Fliese 1 x 2", "dark-gray", "4211379", 10, "tile"),
  demoPart("3070", "Fliese 1 x 1", "yellow", "307024", 6, "tile"),
  demoPart("3039", "Schrägstein 45° 2 x 2", "dark-red", "303926", 6, "slope"),
  demoPart("3040", "Schrägstein 33° 2 x 1", "dark-gray", "304026", 8, "slope"),
  demoPart("3037", "Schrägstein 45° 2 x 4", "red", "303721", 2, "slope"),
  demoPart("4073", "Rundstein 1 x 1", "trans-yellow", "407340", 4, "round-brick"),
  demoPart("4032", "Rundplatte 2 x 2", "light-gray", "403201", 6, "round-plate"),
  demoPart("4589", "Kegel 1 x 1", "dark-gray", "458902", 2, "cone"),
  demoPart("3700", "Technic-Stein 1 x 2 mit Loch", "black", "370026", 4, "technic"),
  demoPart("3626", "Minifiguren-Kopf", "yellow", "362624", 3, "head"),
  demoPart("2423", "Pflanzenteil, Blatt 3-fach", "green", "242328", 4, "plant", 1),
];

const CLONE_TROOPER_PARTS: Part[] = [
  demoPart("3001", "Stein 2 x 4", "white", "4211474", 8, "brick"),
  demoPart("3004", "Stein 1 x 2", "white", "4211470", 10, "brick", 1),
  demoPart("3003", "Stein 2 x 2", "dark-red", "4211504", 6, "brick"),
  demoPart("3004", "Stein 1 x 2", "dark-gray", "4211087", 8, "brick"),
  demoPart("3020", "Platte 2 x 4", "light-gray", "4211468", 6, "plate"),
  demoPart("3023", "Platte 1 x 2", "black", "302326", 12, "plate"),
  demoPart("3024", "Platte 1 x 1", "trans-blue", "302401", 2, "plate"),
  demoPart("3039", "Schrägstein 45° 2 x 2", "dark-gray", "4211134", 4, "slope"),
  demoPart("4073", "Rundstein 1 x 1", "black", "614126", 6, "round-brick"),
  demoPart("4589", "Kegel 1 x 1", "light-gray", "4211388", 4, "cone"),
  demoPart("3700", "Technic-Stein 1 x 2 mit Loch", "black", "370026", 2, "technic"),
  demoPart("3626", "Minifiguren-Kopf", "tan", "6328026", 4, "head"),
];

const TYPEWRITER_PARTS: Part[] = [
  demoPart("3004", "Stein 1 x 2", "green", "302328", 28, "brick"),
  demoPart("3003", "Stein 2 x 2", "dark-green", "4211081", 18, "brick"),
  demoPart("3001", "Stein 2 x 4", "tan", "4211385", 12, "brick", 1),
  demoPart("3005", "Stein 1 x 1", "black", "300526", 24, "brick"),
  demoPart("3024", "Platte 1 x 1", "black", "302426", 16, "plate"),
  demoPart("3020", "Platte 2 x 4", "tan", "4211382", 8, "plate"),
  demoPart("3069", "Fliese 1 x 2", "dark-gray", "4211379", 14, "tile"),
  demoPart("3068", "Fliese 2 x 2", "tan", "4211380", 6, "tile"),
  demoPart("4073", "Rundstein 1 x 1", "black", "614126", 10, "round-brick"),
  demoPart("4032", "Rundplatte 2 x 2", "light-gray", "403201", 8, "round-plate"),
  demoPart("3039", "Schrägstein 45° 2 x 2", "dark-green", "4541978", 6, "slope"),
  demoPart("3700", "Technic-Stein 1 x 2 mit Loch", "dark-gray", "4211055", 8, "technic"),
];

const GENERIC_DEMO_PARTS: Part[] = [
  demoPart("3001", "Stein 2 x 4", "dark-blue", "4211389", 6, "brick"),
  demoPart("3003", "Stein 2 x 2", "yellow", "4211386", 8, "brick"),
  demoPart("3004", "Stein 1 x 2", "white", "300424", 10, "brick"),
  demoPart("3010", "Stein 1 x 4", "red", "4211388", 4, "brick"),
  demoPart("3020", "Platte 2 x 4", "light-gray", "4211002", 6, "plate"),
  demoPart("3068", "Fliese 2 x 2", "tan", "4211380", 4, "tile"),
  demoPart("3039", "Schrägstein 45° 2 x 2", "dark-red", "303926", 4, "slope"),
  demoPart("4073", "Rundstein 1 x 1", "trans-yellow", "407340", 2, "round-brick"),
  demoPart("3700", "Technic-Stein 1 x 2 mit Loch", "black", "370026", 4, "technic"),
  demoPart("2423", "Pflanzenteil, Blatt 3-fach", "green", "242328", 2, "plant"),
];

interface DemoRecord {
  set: Omit<LegoSet, "parts">;
  parts: Part[];
}

function makeRecord(
  id: string,
  name: string,
  year: number,
  theme: string,
  totalParts: number,
  imageUrl: string | null,
  parts: Part[],
  cover: LegoSet["cover"],
): DemoRecord {
  return {
    set: {
      id,
      name,
      year,
      theme,
      totalParts,
      imageSrc: imageUrl,
      remoteImageUrl: imageUrl,
      status: "planned",
      addedAt: new Date().toISOString(),
      builtQuantity: 0,
      totalQuantity: 0,
      pickCount: 0,
      itemCount: parts.length,
      imagesPending: 0,
      cover,
    },
    parts: parts.map((part) => ({ ...part })),
  };
}

const records: DemoRecord[] = [
  makeRecord(
    "10305-1",
    "Löwenritter-Burg",
    2022,
    "Icons",
    4515,
    LION_CASTLE_IMAGE,
    LION_CASTLE_PARTS,
    { from: "#1d4578", to: "#0c203d", shape: "slope", color: "#7e2329", accent: "#f5c51d" },
  ),
  makeRecord(
    "75372-1",
    "Clone Trooper Battle Pack",
    2024,
    "Star Wars",
    215,
    CLONE_TROOPER_IMAGE,
    CLONE_TROOPER_PARTS,
    { from: "#7a2b20", to: "#2e1111", shape: "brick", color: "#f3efe7", accent: "#f5c51d" },
  ),
  makeRecord(
    "21327-1",
    "Schreibmaschine",
    2021,
    "Ideas",
    2080,
    TYPEWRITER_IMAGE,
    TYPEWRITER_PARTS,
    { from: "#1c5b47", to: "#0b2a26", shape: "brick", color: "#2c7a4b", accent: "#d8c193" },
  ),
];

// Startzustand der Demo: ein paar Teile liegen bereits auf der Suchliste.
for (const [partId, picked] of Object.entries({
  "3001:medium-blue": 3,
  "3020:tan": 4,
  "3039:dark-red": 6,
  "4073:trans-yellow": 0,
})) {
  const target = records[0].parts.find((part) => part.id === partId);
  if (target) {
    target.listed = true;
    target.picked = picked;
  }
}

const SEARCH_CATALOG: SetSearchResult[] = [
  {
    id: "10305-1",
    name: "Lion Knights' Castle",
    year: 2022,
    themeId: 721,
    theme: "Icons",
    totalParts: 4515,
    imageUrl: LION_CASTLE_IMAGE,
    setUrl: "https://rebrickable.com/sets/10305-1/",
    alreadyAdded: true,
  },
  {
    id: "10307-1",
    name: "Eiffel Tower",
    year: 2022,
    themeId: 721,
    theme: "Icons",
    totalParts: 10001,
    imageUrl: "https://cdn.rebrickable.com/media/sets/10307-1/112417.jpg",
    setUrl: "https://rebrickable.com/sets/10307-1/",
    alreadyAdded: false,
  },
  {
    id: "10316-1",
    name: "Lord of the Rings: Rivendell",
    year: 2023,
    themeId: 721,
    theme: "Icons",
    totalParts: 6181,
    imageUrl: "https://cdn.rebrickable.com/media/sets/10316-1/132394.jpg",
    setUrl: "https://rebrickable.com/sets/10316-1/",
    alreadyAdded: false,
  },
  {
    id: "21327-1",
    name: "Typewriter",
    year: 2021,
    themeId: 576,
    theme: "Ideas",
    totalParts: 2080,
    imageUrl: TYPEWRITER_IMAGE,
    setUrl: "https://rebrickable.com/sets/21327-1/",
    alreadyAdded: true,
  },
  {
    id: "21348-1",
    name: "Dungeons & Dragons: Red Dragon's Tale",
    year: 2024,
    themeId: 576,
    theme: "Ideas",
    totalParts: 3747,
    imageUrl: "https://cdn.rebrickable.com/media/sets/21348-1/138409.jpg",
    setUrl: "https://rebrickable.com/sets/21348-1/",
    alreadyAdded: false,
  },
  {
    id: "75372-1",
    name: "Clone Trooper & Battle Droid Battle Pack",
    year: 2024,
    themeId: 158,
    theme: "Star Wars",
    totalParts: 215,
    imageUrl: CLONE_TROOPER_IMAGE,
    setUrl: "https://rebrickable.com/sets/75372-1/",
    alreadyAdded: true,
  },
  {
    id: "10300-1",
    name: "Back to the Future Time Machine",
    year: 2022,
    themeId: 721,
    theme: "Icons",
    totalParts: 1872,
    imageUrl: "https://cdn.rebrickable.com/media/sets/10300-1/99954.jpg",
    setUrl: "https://rebrickable.com/sets/10300-1/",
    alreadyAdded: false,
  },
  {
    id: "10294-1",
    name: "Titanic",
    year: 2021,
    themeId: 721,
    theme: "Icons",
    totalParts: 9092,
    imageUrl: "https://cdn.rebrickable.com/media/sets/10294-1/93446.jpg",
    setUrl: "https://rebrickable.com/sets/10294-1/",
    alreadyAdded: false,
  },
];

function updateRecordMetrics(record: DemoRecord) {
  record.set.itemCount = record.parts.length;
  record.set.pickCount = record.parts.filter((part) => part.listed).length;
  record.set.builtQuantity = record.parts.reduce((sum, part) => sum + part.picked, 0);
  record.set.totalQuantity = record.parts.reduce((sum, part) => sum + partTotal(part), 0);
}

function currentSet(record: DemoRecord): LegoSet {
  updateRecordMetrics(record);
  return { ...record.set, parts: [] };
}

function findTarget(setId: string, partNum: string, colorId: string) {
  const record = records.find((item) => item.set.id === setId);
  const part = record?.parts.find(
    (item) => item.partNum === partNum && item.colorId === colorId,
  );
  return { record, part };
}

export const demoBackend = {
  mode: "demo" as const,

  async listSets(): Promise<LegoSet[]> {
    return records.map(currentSet);
  },

  async getSetParts(setId: string): Promise<Part[]> {
    const record = records.find((item) => item.set.id === setId);
    return record ? record.parts.map((part) => ({ ...part })) : [];
  },

  async getApiStatus(): Promise<boolean> {
    return true;
  },

  async searchSets(params: {
    query: string;
    page: number;
    pageSize: number;
    ordering: string;
  }): Promise<SetSearchResponse> {
    const query = normalizeSearchText(params.query.trim());
    const addedIds = new Set(records.map((record) => record.set.id));

    let results = SEARCH_CATALOG.filter((entry) => {
      if (!query) return true;
      const haystack = normalizeSearchText(
        `${entry.id} ${entry.name} ${entry.theme} ${entry.year}`,
      );
      return query.split(/\s+/).every((token) => haystack.includes(token));
    }).map((entry) => ({ ...entry, alreadyAdded: addedIds.has(entry.id) }));

    if (params.ordering === "-year") {
      results = [...results].sort((a, b) => b.year - a.year);
    } else if (params.ordering === "-num_parts") {
      results = [...results].sort((a, b) => b.totalParts - a.totalParts);
    } else if (params.ordering === "name") {
      results = [...results].sort((a, b) => a.name.localeCompare(b.name, "de"));
    } else if (query) {
      results = [...results].sort((a, b) => {
        const aId = normalizeSearchText(a.id).includes(query) ? 0 : 1;
        const bId = normalizeSearchText(b.id).includes(query) ? 0 : 1;
        return aId - bId;
      });
    }

    const start = (Math.max(1, params.page) - 1) * params.pageSize;
    const pageResults = results.slice(start, start + params.pageSize);

    return {
      count: results.length,
      page: params.page,
      pageSize: params.pageSize,
      results: pageResults,
    };
  },

  async addSet(setNum: string): Promise<LegoSet> {
    const existing = records.find((record) => record.set.id === setNum);
    if (existing) return currentSet(existing);

    const entry = SEARCH_CATALOG.find((item) => item.id === setNum);
    if (!entry) {
      throw new Error(
        "Im Demo-Modus lassen sich nur die angezeigten Beispiel-Sets hinzufügen. In der Desktop-App übernimmt das Rust-Backend.",
      );
    }

    const parts = GENERIC_DEMO_PARTS.map((part, index) => ({
      ...part,
      id: `${part.partNum}:${part.colorId}`,
      quantity: Math.max(1, Math.round(part.quantity * ((index % 3) + 1))),
      picked: 0,
      listed: false,
    }));
    const record = makeRecord(
      entry.id,
      entry.name,
      entry.year,
      entry.theme,
      entry.totalParts,
      entry.imageUrl,
      parts,
      {
        from: "#284b63",
        to: "#0e1c2b",
        shape: "brick",
        color: "#f5c51d",
        accent: "#d8c193",
      },
    );
    records.push(record);
    return currentSet(record);
  },

  async refreshSetImages(_setNum: string): Promise<void> {
    return;
  },

  async setPickListItem(
    target: { setId: string; partNum: string; colorId: string },
    listed: boolean,
  ): Promise<void> {
    const { record, part } = findTarget(target.setId, target.partNum, target.colorId);
    if (!part || !record) return;
    part.listed = listed;
    if (!listed) part.picked = 0;
    updateRecordMetrics(record);
  },

  async setPartPicked(
    target: { setId: string; partNum: string; colorId: string },
    quantity: number,
  ): Promise<void> {
    const { record, part } = findTarget(target.setId, target.partNum, target.colorId);
    if (!part || !record) return;
    part.listed = true;
    part.picked = Math.max(0, Math.min(partTotal(part), Math.round(quantity)));
    updateRecordMetrics(record);
  },

  async removePickListItem(target: {
    setId: string;
    partNum: string;
    colorId: string;
  }): Promise<void> {
    await demoBackend.setPickListItem(target, false);
  },

  async clearPickList(setId: string): Promise<void> {
    const record = records.find((item) => item.set.id === setId);
    if (!record) return;
    for (const part of record.parts) {
      part.listed = false;
      part.picked = 0;
    }
    updateRecordMetrics(record);
  },

  async subscribeImageProgress(
    _handler: (progress: ImageProgress) => void,
  ): Promise<() => void> {
    return () => {};
  },
};
