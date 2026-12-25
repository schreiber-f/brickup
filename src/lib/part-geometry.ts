import type { PartShape } from "@/data/lego";

type Pt = [number, number];

type Poly = {
  kind: "poly";
  points: Pt[];
  fill: string;
  opacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
};

type Oval = {
  kind: "ellipse";
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill: string;
  opacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
};

type StrokePath = {
  kind: "path";
  d: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  strokeOpacity?: number;
};

export type Primitive = Poly | Oval | StrokePath;

const AX = 0.866;
const AY = 0.5;
const SQRT2 = Math.SQRT2;
const STUD_HEIGHT = 0.22;

const BRICK_HEIGHT = 1.16;
const PLATE_HEIGHT = 0.42;
const TILE_HEIGHT = 0.4;

function proj(x: number, y: number, z: number): Pt {
  return [(x - y) * AX, (x + y) * AY - z];
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value)) return [148, 163, 184];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex(r: number, g: number, b: number) {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
}

function mix(a: string, b: string, t: number) {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  return toHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}

function tint(hex: string, t: number) {
  return mix(hex, "#ffffff", t);
}

function shade(hex: string, t: number) {
  return mix(hex, "#070f1c", t);
}

function luminance(hex: string) {
  const [r, g, b] = parseHex(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function makePartPalette(hex: string) {
  const isLight = luminance(hex) > 0.7;

  return {
    isLight,
    left: isLight ? shade(hex, 0.09) : tint(hex, 0.03),
    right: shade(hex, isLight ? 0.22 : 0.26),
    top: tint(hex, isLight ? 0.03 : 0.22),
    edge: shade(hex, isLight ? 0.5 : 0.42),
    studSide: isLight ? shade(hex, 0.08) : tint(hex, 0.12),
    studTop: tint(hex, isLight ? 0.18 : 0.36),
    body: isLight ? shade(hex, 0.08) : tint(hex, 0.02),
    bodyDeep: shade(hex, isLight ? 0.24 : 0.22),
  };
}

function addShadow(
  prims: Primitive[],
  rx: number,
  ry: number,
  cx: number,
  cy: number,
) {
  prims.push({
    kind: "ellipse",
    cx,
    cy,
    rx,
    ry,
    fill: "#0b1526",
    opacity: 0.11,
  });
}

function addStud(
  prims: Primitive[],
  cx: number,
  cy: number,
  z: number,
  base: string,
  radius = 0.3,
  height = STUD_HEIGHT,
) {
  const pal = makePartPalette(base);
  const [sx, baseY] = proj(cx, cy, z);
  const topY = baseY - height;
  const rx = radius * SQRT2 * AX;
  const ry = radius * SQRT2 * AY;

  prims.push({
    kind: "ellipse",
    cx: sx,
    cy: baseY,
    rx,
    ry,
    fill: pal.studSide,
  });
  prims.push({
    kind: "poly",
    points: [
      [sx - rx, topY],
      [sx + rx, topY],
      [sx + rx, baseY],
      [sx - rx, baseY],
    ],
    fill: pal.studSide,
  });
  prims.push({
    kind: "ellipse",
    cx: sx,
    cy: topY,
    rx,
    ry,
    fill: pal.studTop,
    stroke: pal.edge,
    strokeOpacity: 0.28,
    strokeWidth: 0.026,
  });
}

function addBlock(
  prims: Primitive[],
  x0: number,
  y0: number,
  w: number,
  d: number,
  z0: number,
  h: number,
  base: string,
  options: { studs?: boolean; holes?: boolean } = {},
) {
  const pal = makePartPalette(base);
  const topZ = z0 + h;

  const A = proj(x0, y0, topZ);
  const B = proj(x0 + w, y0, topZ);
  const C = proj(x0 + w, y0 + d, topZ);
  const D = proj(x0, y0 + d, topZ);
  const B0 = proj(x0 + w, y0, z0);
  const C0 = proj(x0 + w, y0 + d, z0);
  const D0 = proj(x0, y0 + d, z0);

  // Left face (y = y0 + d)
  prims.push({
    kind: "poly",
    points: [D, C, C0, D0],
    fill: pal.left,
    stroke: pal.edge,
    strokeOpacity: 0.3,
    strokeWidth: 0.035,
  });
  // Right face (x = x0 + w)
  prims.push({
    kind: "poly",
    points: [B, C, C0, B0],
    fill: pal.right,
    stroke: pal.edge,
    strokeOpacity: 0.3,
    strokeWidth: 0.035,
  });
  // Top face
  prims.push({
    kind: "poly",
    points: [A, B, C, D],
    fill: pal.top,
    stroke: pal.edge,
    strokeOpacity: 0.35,
    strokeWidth: 0.035,
  });

  if (options.holes) {
    for (let i = 0; i < w; i += 1) {
      const [hx, hy] = proj(x0 + i + 0.5, y0 + d, z0 + h * 0.48);
      prims.push({
        kind: "ellipse",
        cx: hx,
        cy: hy,
        rx: 0.23,
        ry: 0.22,
        fill: pal.top,
        stroke: pal.edge,
        strokeOpacity: 0.4,
        strokeWidth: 0.035,
      });
      prims.push({
        kind: "ellipse",
        cx: hx,
        cy: hy + 0.02,
        rx: 0.145,
        ry: 0.14,
        fill: "#081120",
      });
    }
  }

  if (options.studs !== false) {
    for (let sum = 0; sum <= w + d - 2; sum += 1) {
      for (let i = 0; i < w; i += 1) {
        const j = sum - i;
        if (j < 0 || j >= d) continue;
        addStud(prims, x0 + i + 0.5, y0 + j + 0.5, topZ, base);
      }
    }
  }
}

function addCylinder(
  prims: Primitive[],
  cx: number,
  cy: number,
  z0: number,
  h: number,
  radius: number,
  base: string,
  options: { studRadius?: number; studHeight?: number } = {},
) {
  const pal = makePartPalette(base);
  const [sx, baseY] = proj(cx, cy, z0);
  const topY = baseY - h;
  const rx = radius * SQRT2 * AX;
  const ry = radius * SQRT2 * AY;

  prims.push({
    kind: "ellipse",
    cx: sx,
    cy: baseY,
    rx,
    ry,
    fill: pal.bodyDeep,
  });
  prims.push({
    kind: "poly",
    points: [
      [sx - rx, topY],
      [sx + rx, topY],
      [sx + rx, baseY],
      [sx - rx, baseY],
    ],
    fill: pal.body,
  });
  prims.push({
    kind: "ellipse",
    cx: sx,
    cy: topY,
    rx,
    ry,
    fill: pal.top,
    stroke: pal.edge,
    strokeOpacity: 0.32,
    strokeWidth: 0.035,
  });

  if (options.studRadius) {
    addStud(
      prims,
      cx,
      cy,
      z0 + h,
      base,
      options.studRadius,
      options.studHeight ?? STUD_HEIGHT,
    );
  }
}

function addCone(
  prims: Primitive[],
  cx: number,
  cy: number,
  baseR: number,
  topR: number,
  height: number,
  base: string,
) {
  const pal = makePartPalette(base);
  const [sx, baseY] = proj(cx, cy, 0);
  const topY = baseY - height;
  const rxB = baseR * SQRT2 * AX;
  const ryB = baseR * SQRT2 * AY;
  const rxT = topR * SQRT2 * AX;
  const ryT = topR * SQRT2 * AY;

  prims.push({
    kind: "ellipse",
    cx: sx,
    cy: baseY,
    rx: rxB,
    ry: ryB,
    fill: pal.bodyDeep,
  });
  prims.push({
    kind: "poly",
    points: [
      [sx - rxB, baseY],
      [sx + rxB, baseY],
      [sx + rxT, topY],
      [sx - rxT, topY],
    ],
    fill: pal.body,
  });
  prims.push({
    kind: "ellipse",
    cx: sx,
    cy: topY,
    rx: rxT,
    ry: ryT,
    fill: pal.top,
    stroke: pal.edge,
    strokeOpacity: 0.32,
    strokeWidth: 0.035,
  });
  addStud(prims, cx, cy, height, base, 0.19, 0.16);
}

function addSlope(
  prims: Primitive[],
  x0: number,
  y0: number,
  w: number,
  d: number,
  height: number,
  base: string,
) {
  const pal = makePartPalette(base);
  const low = height * 0.26;

  const backLeftTop = proj(x0, y0, height);
  const backRightTop = proj(x0 + w, y0, height);
  const frontLeftLow = proj(x0, y0 + d, low);
  const frontRightLow = proj(x0 + w, y0 + d, low);

  const backRightBottom = proj(x0 + w, y0, 0);
  const frontRightBottom = proj(x0 + w, y0 + d, 0);
  const frontLeftBottom = proj(x0, y0 + d, 0);

  // Front lip (left face)
  prims.push({
    kind: "poly",
    points: [frontLeftLow, frontRightLow, frontRightBottom, frontLeftBottom],
    fill: pal.left,
    stroke: pal.edge,
    strokeOpacity: 0.3,
    strokeWidth: 0.035,
  });
  // Wedge side (right face)
  prims.push({
    kind: "poly",
    points: [backRightTop, frontRightLow, frontRightBottom, backRightBottom],
    fill: pal.right,
    stroke: pal.edge,
    strokeOpacity: 0.3,
    strokeWidth: 0.035,
  });
  // Sloped top
  prims.push({
    kind: "poly",
    points: [backLeftTop, backRightTop, frontRightLow, frontLeftLow],
    fill: pal.top,
    stroke: pal.edge,
    strokeOpacity: 0.35,
    strokeWidth: 0.035,
  });
}

function addBlockShadow(
  prims: Primitive[],
  w: number,
  d: number,
  offset: number,
) {
  const [cx, cy] = proj(w / 2, d / 2, 0);
  addShadow(
    prims,
    (w + d) * 0.43 * AX,
    (w + d) * 0.2 * AY,
    cx,
    cy + offset,
  );
}

export function buildPartGeometry(
  shape: PartShape,
  w: number,
  d: number,
  color: string,
) {
  const prims: Primitive[] = [];

  switch (shape) {
    case "brick": {
      addBlockShadow(prims, w, d, 0.32);
      addBlock(prims, 0, 0, w, d, 0, BRICK_HEIGHT, color, { studs: true });
      break;
    }
    case "plate": {
      addBlockShadow(prims, w, d, 0.2);
      addBlock(prims, 0, 0, w, d, 0, PLATE_HEIGHT, color, { studs: true });
      break;
    }
    case "tile": {
      addBlockShadow(prims, w, d, 0.2);
      addBlock(prims, 0, 0, w, d, 0, TILE_HEIGHT, color, { studs: false });
      break;
    }
    case "slope": {
      addBlockShadow(prims, w, d, 0.34);
      addSlope(prims, 0, 0, w, d, BRICK_HEIGHT, color);
      break;
    }
    case "technic": {
      addBlockShadow(prims, w, d, 0.32);
      addBlock(prims, 0, 0, w, d, 0, BRICK_HEIGHT, color, {
        studs: true,
        holes: true,
      });
      break;
    }
    case "round-brick": {
      const radius = w >= 2 ? 0.93 : 0.46;
      const [sx, sy] = proj(0.5, 0.5, 0);
      addShadow(prims, radius * 1.5, radius * 0.88, sx, sy + 0.28);
      addCylinder(prims, 0.5, 0.5, 0, 1.08, radius, color, { studRadius: 0.3 });
      break;
    }
    case "round-plate": {
      const radius = w >= 2 ? 0.93 : 0.46;
      const [sx, sy] = proj(0.5, 0.5, 0);
      addShadow(prims, radius * 1.5, radius * 0.88, sx, sy + 0.18);
      addCylinder(prims, 0.5, 0.5, 0, PLATE_HEIGHT, radius, color, {
        studRadius: 0.31,
      });
      break;
    }
    case "cone": {
      const [sx, sy] = proj(0.5, 0.5, 0);
      addShadow(prims, 0.68, 0.4, sx, sy + 0.18);
      addCone(prims, 0.5, 0.5, 0.46, 0.23, 1.02, color);
      break;
    }
    case "head": {
      const [sx, sy] = proj(0.55, 0.55, 0);
      addShadow(prims, 0.82, 0.44, sx, sy + 0.28);
      addCylinder(prims, 0.55, 0.55, 0, 1.04, 0.53, color, {
        studRadius: 0.3,
      });
      const face = "#16202e";
      prims.push({
        kind: "ellipse",
        cx: -0.2,
        cy: 0.25,
        rx: 0.055,
        ry: 0.078,
        fill: face,
      });
      prims.push({
        kind: "ellipse",
        cx: 0.2,
        cy: 0.25,
        rx: 0.055,
        ry: 0.078,
        fill: face,
      });
      prims.push({
        kind: "path",
        d: "M -0.23 0.43 Q 0 0.66 0.23 0.43",
        fill: "none",
        stroke: face,
        strokeWidth: 0.055,
        strokeOpacity: 1,
      });
      break;
    }
    case "plant":
      break;
  }

  if (prims.length === 0) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const prim of prims) {
    if (prim.kind === "poly") {
      for (const [x, y] of prim.points) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    } else if (prim.kind === "ellipse") {
      minX = Math.min(minX, prim.cx - prim.rx);
      maxX = Math.max(maxX, prim.cx + prim.rx);
      minY = Math.min(minY, prim.cy - prim.ry);
      maxY = Math.max(maxY, prim.cy + prim.ry);
    }
  }

  const localW = Math.max(maxX - minX, 0.001);
  const localH = Math.max(maxY - minY, 0.001);
  const scale = Math.min(190 / localW, 144 / localH, 56);
  const tx = 120 - ((minX + maxX) / 2) * scale;
  const ty = 90 - ((minY + maxY) / 2) * scale;

  return { prims, scale, tx, ty };
}
