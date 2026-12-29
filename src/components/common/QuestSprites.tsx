import { PX, pixelRects } from "@/components/common/pixel";
import { cn } from "@/lib/utils";

/** Sprite simetris: cukup separuh kirinya, kanannya dicerminkan. */
const mirror = (half: string[]) => half.map((row) => row + [...row].reverse().join(""));

const WOOD = "#b9703a";
const WOOD_DARK = "#8a4d24";
const CREAM = "#f2f0ff";

const CHEST = mirror([
  "....oooo",
  "..ooYYHY",
  ".oYYYHYY",
  "oooooooo",
  "oCCCCCCC",
  "oCDDDDDD",
  "ooooooYY",
  "oCCCCoYo",
  "oCDDDooY",
  "oCDDDDoo",
  "oDDDDDDD",
  "oooooooo",
]);

/** Peti berisi koin. Dekoratif saja; lebar lewat className (semua sprite di sini). */
export function Chest({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 12" shapeRendering="crispEdges" aria-hidden="true" className={cn("shrink-0 overflow-visible motion-safe:animate-koin-bob [animation-delay:-0.4s]", className)}>
      {pixelRects(CHEST, { o: PX.ink, Y: PX.coin, H: PX.shine, C: WOOD, D: WOOD_DARK })}
    </svg>
  );
}

const HOURGLASS = mirror([
  "oooooo",
  "oBBBBB",
  "oooooo",
  ".oWWWW",
  ".oWYYY",
  "..oYYY",
  "...oYY",
  "....oY",
  "....oY",
  "...oWY",
  "..oWWY",
  ".oWWYY",
  ".oWYYY",
  "oooooo",
  "oBBBBB",
  "oooooo",
]);

export function Hourglass({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 16" shapeRendering="crispEdges" aria-hidden="true" className={cn("shrink-0 overflow-visible", className)}>
      {pixelRects(HOURGLASS, { o: PX.ink, B: WOOD, W: CREAM, Y: PX.coin })}
    </svg>
  );
}

const TROPHY = mirror([
  "..oooooo",
  ".ooYYYYY",
  "oYoYHYYY",
  "oYoYHYYY",
  "oYoYHYYY",
  "ooooYYYY",
  "...oYYYY",
  "....oYYY",
  ".....ooY",
  "......oY",
  "....oooo",
  "...oDDDD",
  "...ooooo",
]);

/** `earned` false = bayangan abu-abu untuk piala yang belum didapat. */
export function Trophy({ earned = true, className }: { earned?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 13" shapeRendering="crispEdges" aria-hidden="true" className={cn("shrink-0 overflow-visible fill-segment", className)}>
      {pixelRects(TROPHY, earned ? { o: PX.ink, Y: PX.coin, H: PX.shine, D: WOOD_DARK } : { o: PX.ink, Y: "inherit", H: "inherit", D: "inherit" })}
    </svg>
  );
}

const HIT = ["....Y....", ".Y..Y..Y.", "..YYYYY..", "..YWWWY..", "YYYWWWYYY", "..YWWWY..", "..YYYYY..", ".Y..Y..Y.", "....Y...."];

/** Tanda pukulan kena. */
export function HitMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true" className={cn("shrink-0 overflow-visible motion-safe:animate-koin-sparkle", className)}>
      {pixelRects(HIT, { Y: PX.coin, W: CREAM })}
    </svg>
  );
}
