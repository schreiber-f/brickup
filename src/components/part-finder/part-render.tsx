import * as React from "react";

import type { PartShape } from "@/data/lego";
import { buildPartGeometry, makePartPalette } from "@/lib/part-geometry";
import { cn } from "@/lib/utils";

function customPlant(color: string) {
  const pal = makePartPalette(color);

  return (
    <svg
      viewBox="0 0 240 180"
      aria-hidden="true"
      className="size-full overflow-visible select-none"
    >
      <ellipse cx="120" cy="158" rx="46" ry="9" fill="#0b1526" opacity="0.11" />
      <g transform="translate(120 150)">
        <path
          d="M0 2 C -4 -18 -3 -40 0 -56"
          fill="none"
          stroke={pal.right}
          strokeWidth="8"
          strokeLinecap="round"
        />
        {[-54, 54, 0].map((angle) => (
          <g key={angle} transform={`rotate(${angle}) translate(0 -40)`}>
            <path
              d="M0 0 C -32 -14 -37 -54 0 -75 C 37 -54 32 -14 0 0 Z"
              fill={angle === 0 ? pal.top : angle < 0 ? pal.left : pal.body}
              stroke={pal.edge}
              strokeOpacity="0.35"
              strokeWidth="1.3"
            />
            <path
              d="M0 -9 L0 -63"
              fill="none"
              stroke={pal.edge}
              strokeOpacity="0.35"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

export interface PartRenderProps {
  shape: PartShape;
  color: string;
  w?: number;
  d?: number;
  transparent?: boolean;
  className?: string;
}

export function PartRender({
  shape,
  color,
  w = 1,
  d = 1,
  transparent = false,
  className,
}: PartRenderProps) {
  const geometry = React.useMemo(
    () => buildPartGeometry(shape, w, d, color),
    [shape, w, d, color],
  );

  if (shape === "plant") {
    return (
      <div
        aria-hidden="true"
        className={cn("select-none", className)}
        style={{ opacity: transparent ? 0.86 : 1 }}
      >
        {customPlant(color)}
      </div>
    );
  }

  if (!geometry) return null;

  const { prims, scale, tx, ty } = geometry;

  return (
    <svg
      viewBox="0 0 240 180"
      aria-hidden="true"
      className={cn("size-full overflow-visible select-none", className)}
      style={{ opacity: transparent ? 0.88 : 1 }}
    >
      <g
        transform={`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${scale.toFixed(3)})`}
      >
        {prims.map((prim, index) => {
          if (prim.kind === "poly") {
            return (
              <polygon
                key={index}
                points={prim.points
                  .map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`)
                  .join(" ")}
                fill={prim.fill}
                fillOpacity={prim.opacity}
                stroke={prim.stroke}
                strokeOpacity={prim.strokeOpacity}
                strokeWidth={prim.strokeWidth}
                strokeLinejoin="round"
              />
            );
          }

          if (prim.kind === "ellipse") {
            return (
              <ellipse
                key={index}
                cx={prim.cx}
                cy={prim.cy}
                rx={prim.rx}
                ry={prim.ry}
                fill={prim.fill}
                fillOpacity={prim.opacity}
                stroke={prim.stroke}
                strokeOpacity={prim.strokeOpacity}
                strokeWidth={prim.strokeWidth}
              />
            );
          }

          return (
            <path
              key={index}
              d={prim.d}
              fill={prim.fill}
              stroke={prim.stroke}
              strokeWidth={prim.strokeWidth}
              strokeOpacity={prim.strokeOpacity}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    </svg>
  );
}
