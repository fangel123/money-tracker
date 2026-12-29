import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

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

/** Sel-sel bertanda `mark` sebagai rect tanpa warna (diwarnai lewat class induk). */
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

/** Koin kecil bersegi delapan (ikon saldo di HUD). */
export function PixelCoin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <path d="M3 0h8v2h2v10h-2v2H3v-2H1V2h2z" fill={PX.ink} />
      <path d="M3 2h8v2h1v6h-1v2H3v-2H2V4h1z" fill={PX.coin} />
      <path d="M4 3h2v2H4z" fill={PX.shine} />
    </svg>
  );
}

const GLYPHS = {
  down: ["#####", ".###.", "..#.."],
  left: ["..#", ".##", "###", ".##", "..#"],
  right: ["#..", "##.", "###", "##.", "#.."],
  check: ["......#", ".....##", "#...##.", "##.##..", ".###...", "..#...."],
  close: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  dots: ["##.##.##", "##.##.##"],
  star: ["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", ".#...#."],
} as const;

export type PixelGlyph = keyof typeof GLYPHS;

/** Tanda kecil piksel (panah, centang, silang, titik tiga, bintang) yang ikut warna teks. Lebar lewat className. */
export function PixelIcon({ name, className }: { name: PixelGlyph; className?: string }) {
  const rows = [...GLYPHS[name]];
  return (
    <svg
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("w-2.5 shrink-0 fill-current", className)}
    >
      {pixelMask(rows, "#", name)}
    </svg>
  );
}

const STAR = [
  ".....oo.....",
  "....oFFo....",
  "....oFFo....",
  "oooooFFooooo",
  "oFFFFFFFFFFo",
  ".oFFFFFFFFo.",
  "..oFFFFFFo..",
  "..oFFFFFFo..",
  ".oFFFooFFFo.",
  ".oFoo..ooFo.",
  ".oo......oo.",
];

/** Bintang nilai rekap: emas kalau didapat, abu-abu kalau belum. Lebar lewat className. */
export function PixelStar({ earned, className }: { earned: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 12 11" shapeRendering="crispEdges" aria-hidden="true" className={cn("shrink-0 overflow-visible", className)}>
      {pixelRects(STAR, { o: PX.ink }, "o")}
      <g className={earned ? "fill-cartoon-yellow" : "fill-segment"}>{pixelMask(STAR, "F", "f")}</g>
      {earned && <path d="M5 2h1v3H2V4h3z" fill={PX.shine} />}
    </svg>
  );
}
