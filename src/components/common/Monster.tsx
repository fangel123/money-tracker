import { PX, pixelRects } from "@/components/common/pixel";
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
const BODY = HALF.map((row) => row + [...row].reverse().join(""));
const PALETTE = { o: PX.ink, R: "#ff5470", D: "#b52a45", W: "#f2f0ff", K: PX.ink };

/** Bos boros: monster yang sedang mengunyah koin. Dekoratif saja; lebar lewat className. */
export function Monster({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 19" shapeRendering="crispEdges" aria-hidden="true" className={cn("shrink-0 overflow-visible motion-safe:animate-koin-bob [animation-delay:-0.4s]", className)}>
      {pixelRects(BODY, PALETTE)}
      <path d="M8 11h2v1h1v2h-1v1H8v-1H7v-2h1z" fill={PX.coin} />
      <path d="M8 12h1v1H8z" fill={PX.shine} />
    </svg>
  );
}
