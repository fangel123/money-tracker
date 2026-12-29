import { PX, pixelRects } from "@/components/common/pixel";
import type { BossId } from "@/lib/boss";
import { cn } from "@/lib/utils";

/** Separuh kiri monster 18×19; kanannya dicerminkan. */
const HALF = [
  "..oo.....",
  ".oWWo....",
  ".oWWWoooo",
  "..oWRRRRR",
  "..oRRRRRR",
  ".oRooRRRR",
  ".oRWoooRR",
  "oRRWKKoRR",
  "oRRWWWWRR",
  "oRRRRRRRR",
  "oRoWWoWWo",
  "oRoWWoWWo",
  "oRooooooo",
  "oRooooooo",
  "oRooWooWo",
  "oRRoWooWo",
  ".oDRRRRRR",
  ".oDDoDDDD",
  "..oo.oooo",
];
const mirror = (half: string[]) => half.map((row) => row + [...row].reverse().join(""));
const BODY = mirror(HALF);
/** Kalah: matanya jadi tanda silang. */
const DEFEATED = mirror(HALF.map((row, y) => (y >= 5 && y <= 8 ? row.slice(0, 3) + ["oRRoRR", "RooRRR", "RooRRR", "oRRoRR"][y - 5] : row)));

const CREAM = "#f2f0ff";
/** Uapnya di luar badan, jadi ikut warna yang kontras dengan kartunya: krem di mode malam, gelap di mode siang. */
const STEAM = "rgb(var(--bubble))";
const COLORS: Record<BossId, { body: string; shade: string }> = {
  hungry: { body: "#ff5470", shade: "#b52a45" },
  coffee: { body: "#b9703a", shade: "#7c4420" },
  delivery: { body: "#4b8ff0", shade: "#2a5cab" },
  discount: { body: "#9a6bf0", shade: "#6a40b8" },
};

type Cell = [x: number, y: number, w: number, h: number, color: string];
/** Ciri masing-masing bos: uap kopi, helm kurir, label diskon. */
const EXTRAS: Record<BossId, Cell[]> = {
  hungry: [],
  coffee: [
    [6, -4, 1, 2, STEAM],
    [7, -2, 1, 2, STEAM],
    [6, 0, 1, 1, STEAM],
    [9, -5, 1, 2, STEAM],
    [8, -3, 1, 2, STEAM],
    [9, -1, 1, 1, STEAM],
    [12, -4, 1, 2, STEAM],
    [11, -2, 1, 2, STEAM],
    [12, 0, 1, 1, STEAM],
  ],
  delivery: [
    [4, 0, 10, 1, PX.ink],
    [3, 1, 12, 1, PX.ink],
    [4, 1, 10, 1, PX.green],
    [2, 2, 14, 2, PX.ink],
    [3, 2, 12, 2, PX.green],
    [5, 2, 2, 1, "#a6f5b5"],
    [1, 4, 16, 1, PX.ink],
  ],
  discount: [
    [14, -3, 6, 6, PX.ink],
    [15, -2, 4, 4, PX.coin],
    [15, -2, 1, 1, PX.ink],
    [18, -2, 1, 1, PX.ink],
    [15, 1, 1, 1, PX.ink],
    [17, -1, 1, 1, PX.ink],
    [16, 0, 1, 1, PX.ink],
  ],
};

interface MonsterProps {
  /** Kosong = bos boros di rekap. */
  boss?: BossId;
  /** alive: bergoyang. defeated: terbalik dan diam. unknown: hanya bayangannya. */
  look?: "alive" | "defeated" | "unknown";
  className?: string;
}

/** Bos: monster yang sedang mengunyah koin. Dekoratif saja; lebar lewat className. */
export function Monster({ boss = "hungry", look = "alive", className }: MonsterProps) {
  const { body, shade } = COLORS[boss];
  const hidden = "#22254b";
  const palette = look === "unknown" ? { o: PX.ink, R: hidden, D: hidden, W: hidden, K: hidden } : { o: PX.ink, R: body, D: shade, W: CREAM, K: PX.ink };
  return (
    <svg
      viewBox="0 0 18 19"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", look === "alive" && "motion-safe:animate-koin-bob [animation-delay:-0.4s]", look === "defeated" && "rotate-180", className)}
    >
      {pixelRects(look === "defeated" ? DEFEATED : BODY, palette)}
      {look !== "unknown" && EXTRAS[boss].map(([x, y, width, height, fill], i) => <rect key={i} x={x} y={y} width={width} height={height} fill={fill} />)}
      {look === "alive" && (
        <>
          <path d="M8 11h2v1h1v2h-1v1H8v-1H7v-2h1z" fill={PX.coin} />
          <path d="M8 12h1v1H8z" fill={PX.shine} />
        </>
      )}
    </svg>
  );
}
