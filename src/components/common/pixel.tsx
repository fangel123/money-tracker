import type { ReactNode } from "react";

/**
 * Peta piksel → <rect>. Tiap baris string, tiap karakter satu piksel; "." = kosong.
 * Piksel bersebelahan dengan warna sama digabung jadi satu rect supaya SVG-nya ringan.
 */
export function pixelRects(rows: string[], palette: Record<string, string>, keyPrefix = "p"): ReactNode[] {
  const rects: ReactNode[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let run = 1;
      while (x + run < row.length && row[x + run] === ch) run++;
      const fill = palette[ch];
      if (ch !== "." && fill) {
        // "inherit": tanpa atribut fill, supaya warnanya bisa diatur lewat class di <g> induknya
        rects.push(<rect key={`${keyPrefix}-${x}-${y}`} x={x} y={y} width={run} height={1} fill={fill === "inherit" ? undefined : fill} />);
      }
      x += run;
    }
  });
  return rects;
}

/** Sel-sel bertanda `mark` sebagai rect tanpa warna (untuk clipPath, atau diwarnai lewat class induk). */
export function pixelMask(rows: string[], mark: string, keyPrefix = "m"): ReactNode[] {
  return pixelRects(rows, { [mark]: "inherit" }, keyPrefix);
}

/** Warna dasar Koin Quest yang dipakai sprite. */
export const PX = {
  ink: "#0b0c1f",
  coin: "#ffd23f",
  shine: "#fff3a0",
  shade: "#e0a400",
  pink: "#ff6fa1",
  red: "#ff4f6d",
  cyan: "#5ad1ff",
  green: "#5ce07a",
  white: "#ffffff",
  steel: "#c9c3ef",
  broken: "#5a2340",
} as const;

/** Koin kecil 8×8 (efek terbang/hujan koin, ikon saldo). */
export function PixelCoin({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 8 8" shapeRendering="crispEdges" className={className} aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title && <title>{title}</title>}
      {pixelRects(
        ["..oooo..", ".oYYYYo.", "oYHYYYDo", "oYHYYYDo", "oYYYYYDo", "oYYYYDDo", ".oDDDDo.", "..oooo.."],
        { o: PX.ink, Y: PX.coin, H: PX.shine, D: PX.shade }
      )}
    </svg>
  );
}
