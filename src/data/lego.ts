export type PartShape =
  | "brick"
  | "plate"
  | "tile"
  | "slope"
  | "round-brick"
  | "round-plate"
  | "cone"
  | "technic"
  | "head"
  | "plant";

export type PartCategory = string;

export interface PartColor {
  id: string;
  name: string;
  hex: string;
  transparent?: boolean;
}

export interface Part {
  id: string;
  name: string;
  partNum: string;
  elementId: string | null;
  category: string;
  categoryId?: number;
  colorId: string;
  colorName: string;
  colorHex: string;
  colorTransparent: boolean;
  quantity: number;
  spare: number;
  picked: number;
  listed: boolean;
  imageSrc: string | null;
  remoteImageUrl: string | null;
  shape: PartShape;
  w: number;
  d: number;
}

export interface SetCover {
  from: string;
  to: string;
  shape: PartShape;
  color: string;
  accent: string;
}

export interface LegoSet {
  id: string;
  name: string;
  year: number;
  theme: string;
  totalParts: number;
  parts: Part[];
  imageSrc: string | null;
  remoteImageUrl: string | null;
  status: string;
  addedAt: string;
  builtQuantity: number;
  totalQuantity: number;
  pickCount: number;
  itemCount: number;
  imagesPending: number;
  cover: SetCover;
}

export interface PickEntry {
  part: Part;
  color: PartColor;
  total: number;
  picked: number;
}

export interface PickSummary {
  count: number;
  totalPieces: number;
  pickedPieces: number;
  donePositions: number;
}

export interface SetSearchResult {
  id: string;
  name: string;
  year: number;
  themeId: number;
  theme: string;
  totalParts: number;
  imageUrl: string | null;
  setUrl: string;
  alreadyAdded: boolean;
}

export interface SetSearchResponse {
  count: number;
  page: number;
  pageSize: number;
  results: SetSearchResult[];
}

export interface ImageProgress {
  setNum: string;
  total: number;
  done: number;
  failed: number;
  finished: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  "Baseplates": "Grundplatten",
  "Bricks": "Steine",
  "Bricks Special": "Spezialsteine",
  "Bricks Sloped": "Schrägsteine",
  "Bricks Wedged": "Keilsteine",
  "Bricks Curved": "Gewölbte Steine",
  "Bricks Round and Cones": "Rundsteine & Kegel",
  "Plates": "Platten",
  "Plates Special": "Spezialplatten",
  "Plates Wedged": "Keilplatten",
  "Plates Round Curved and Dishes": "Runde Platten",
  "Tiles": "Fliesen",
  "Tiles Special": "Spezialfliesen",
  "Tiles Round and Curved": "Runde Fliesen",
  "Panels": "Verkleidungen",
  "Windows and Doors": "Fenster & Türen",
  "Containers": "Behälter",
  "Rock": "Felsen",
  "Animals / Creatures": "Tiere",
  "Animal / Creature Body Parts": "Tierkörperteile",
  "Animal / Creature Accessories": "Tierzubehör",
  "Plants & Trees": "Pflanzen",
  "Wheels and Tyres": "Räder & Reifen",
  "Hinges, Arms and Turntables": "Gelenke & Arme",
  "Tubes and Hoses": "Rohre & Schläuche",
  "Bars, Ladders and Fences": "Stangen & Zäune",
  "Supports, Girders and Cranes": "Stützen & Träger",
  "Flags, Banners and Signs": "Flaggen & Schilder",
  "Transportation - Land": "Fahrzeuge",
  "Transportation - Sea and Air": "Schiffe & Flugzeuge",
  "String, Bands and Reels": "Seile & Rollen",
  "Tools": "Werkzeuge",
  "Magnets and Holders": "Magnete & Halter",
  "Projectiles / Launchers": "Geschosse & Werfer",
  "Energy Effects": "Energieeffekte",
  "Minifiguren": "Figuren",
  "Minifigs": "Figuren",
  "Minifig Heads": "Figuren-Köpfe",
  "Minifig Upper Body": "Figuren-Oberkörper",
  "Minifig Lower Body": "Figuren-Unterkörper",
  "Minifig Accessories": "Figuren-Zubehör",
  "Minifig Headwear": "Figuren-Kopfbedeckung",
  "Minifig Neckwear": "Figuren-Halsbekleidung",
  "Minifig Hipwear": "Figuren-Hüftbekleidung",
  "Minifig Headwear Accessories": "Figuren-Kopfzubehör",
  "Minifig Shields, Weapons, & Tools": "Figuren-Waffen & Schilde",
  "Technic Bricks": "Technik-Steine",
  "Technic Connectors": "Technik-Verbinder",
  "Technic Beams": "Technik-Balken",
  "Technic Beams Special": "Technik-Spezialbalken",
  "Technic Axles": "Technik-Achsen",
  "Technic Pins": "Technik-Stifte",
  "Technic Bushes": "Technik-Buchsen",
  "Technic Gears": "Technik-Zahnräder",
  "Technic Panels": "Technik-Verkleidungen",
  "Technic Special": "Technik-Spezialteile",
  "Technic Steering, Suspension and Engine": "Technik-Lenkung & Motor",
  "Pneumatics": "Pneumatik",
  "Mechanical": "Mechanik",
  "Electronics": "Elektronik",
  "Stickers": "Aufkleber",
  "Windscreens and Fuselage": "Windschutzscheiben",
  "Non-Buildable Figures (Duplo, Fabuland, etc)": "Figuren (Duplo)",
  "Large Buildable Figures": "Große Figuren",
  "Gear Parts": "Zahnradteile",
};

export function displayCategory(category: string): string {
  if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
  if (category.startsWith("Minifig")) return "Figuren";
  if (category.startsWith("Technic")) return "Technik";
  return category;
}

export function partColor(part: Part): PartColor {
  return {
    id: part.colorId,
    name: part.colorName,
    hex: part.colorHex,
    transparent: part.colorTransparent,
  };
}

export function partTotal(part: Part): number {
  return part.quantity + part.spare;
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("de-DE").format(value);
}

export function dimensionsFromName(name: string): [number, number] {
  const match = name.match(/(\d+)\s*[x×]\s*(\d+)/i);
  if (!match) return [1, 1];
  const w = Number(match[1]);
  const d = Number(match[2]);
  if (!Number.isFinite(w) || !Number.isFinite(d)) return [1, 1];
  return [Math.min(w, 4), Math.min(d, 4)];
}

export function inferPartShape(
  name: string,
  category: string,
  categoryId?: number,
): PartShape {
  const lower = `${name} ${category}`.toLowerCase();

  if (
    categoryId === 0 ||
    lower.includes("minifiguren") ||
    lower.includes("minifig")
  ) {
    return lower.includes("head") || lower.includes("kopf") ? "head" : "brick";
  }
  if (
    lower.includes("plant") ||
    lower.includes("leaf") ||
    lower.includes("leaves") ||
    lower.includes("tree") ||
    lower.includes("flower") ||
    lower.includes("pflanze") ||
    lower.includes("blatt")
  ) {
    return "plant";
  }
  if (lower.includes("slope") || lower.includes("schräg") || lower.includes("curved")) {
    return "slope";
  }
  if (
    lower.includes("technic") ||
    lower.includes("beam") ||
    lower.includes("axle") ||
    lower.includes("pin")
  ) {
    return "technic";
  }
  if (lower.includes("cone") || lower.includes("kegel")) return "cone";
  if (
    lower.includes("round") ||
    lower.includes("cylinder") ||
    lower.includes("dish") ||
    lower.includes("rund")
  ) {
    return lower.includes("plate") || lower.includes("platte") || lower.includes("dish")
      ? "round-plate"
      : "round-brick";
  }
  if (lower.includes("tile") || lower.includes("fliese")) return "tile";
  if (lower.includes("plate") || lower.includes("platte") || lower.includes("baseplate")) {
    return "plate";
  }
  if (lower.includes("head") || lower.includes("kopf")) return "head";
  return "brick";
}

const COVER_PALETTES = [
  { from: "#1d4578", to: "#0c203d", accent: "#f5c51d", color: "#7e2329" },
  { from: "#7a2b20", to: "#2e1111", accent: "#f5c51d", color: "#f3efe7" },
  { from: "#1c5b47", to: "#0b2a26", accent: "#d8c193", color: "#2c7a4b" },
  { from: "#4a2c6b", to: "#1b1030", accent: "#f5c51d", color: "#4c8fd9" },
  { from: "#284b63", to: "#0e1c2b", accent: "#d8c193", color: "#d8c193" },
  { from: "#5a3a1e", to: "#23140a", accent: "#f5c51d", color: "#f5c51d" },
];

const COVER_SHAPES: PartShape[] = [
  "brick",
  "slope",
  "plate",
  "round-brick",
  "brick",
  "tile",
];

function hashString(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function makeSetCover(seed: string): SetCover {
  const hash = hashString(seed);
  const palette = COVER_PALETTES[hash % COVER_PALETTES.length];
  return {
    from: palette.from,
    to: palette.to,
    shape: COVER_SHAPES[(hash >>> 3) % COVER_SHAPES.length],
    color: palette.color,
    accent: palette.accent,
  };
}
