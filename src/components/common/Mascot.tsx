"use client";

import { cn } from "@/lib/utils";
import type { CostumeId } from "@/lib/costumes";
import { CostumeSprite } from "@/components/common/CostumeSprite";
import { useCostume } from "@/components/providers/CostumeProvider";
import { PX, pixelRects } from "@/components/common/pixel";

export type MascotMood = "happy" | "worried" | "sleepy" | "celebrate";

interface MascotProps {
  size?: number;
  mood?: MascotMood;
  /**
   * none: diam (default). blink: hanya berkedip — aman untuk logo kecil.
   * full: berkedip + gerak sprite sesuai mood (lompat kecil, gemetar, napas tidur, loncat girang)
   * plus keringat / zzz / kilau. Semua gerak mati otomatis kalau "kurangi gerakan" aktif.
   */
  motion?: "none" | "blink" | "full";
  /** Kosong = kostum yang sedang dipakai pengguna. */
  costume?: CostumeId;
  className?: string;
}

/** Koin 14×14: o garis, Y emas, H kilap. */
const BODY = [
  "......oo......",
  "...oooYYooo...",
  "..oYYYYYYYYo..",
  ".oYYHHYYYYYYo.",
  ".oYHYYYYYYYYo.",
  ".oYHYYYYYYYYo.",
  "oYYYYYYYYYYYYo",
  "oYYYYYYYYYYYYo",
  ".oYYYYYYYYYYo.",
  ".oYYYYYYYYYYo.",
  ".oYYYYYYYYYYo.",
  "..oYYYYYYYYo..",
  "...oooYYooo...",
  "......oo......",
];
const PALETTE = { o: PX.ink, Y: PX.coin, H: PX.shine };

type Cell = [x: number, y: number, w?: number, h?: number, color?: string];
const draw = (cells: Cell[], key: string) =>
  cells.map(([x, y, w = 1, h = 1, color = PX.ink], i) => <rect key={`${key}${i}`} x={x} y={y} width={w} height={h} fill={color} />);

const EYES_OPEN: Cell[] = [[5, 6, 1, 2], [8, 6, 1, 2]];
const EYES_SHUT: Cell[] = [[4, 7, 2, 1], [8, 7, 2, 1]];
const EYES_HAPPY: Cell[] = [[4, 6], [3, 7], [5, 7], [9, 6], [8, 7], [10, 7]];
const MOUTH: Record<MascotMood, Cell[]> = {
  happy: [[5, 9], [8, 9], [6, 10, 2, 1]],
  worried: [[6, 9, 2, 1], [5, 10], [8, 10]],
  sleepy: [[6, 10, 2, 1]],
  celebrate: [[5, 9, 4, 1], [5, 10], [6, 10, 2, 1, PX.red], [8, 10], [6, 11, 2, 1]],
};
const BROWS_WORRIED: Cell[] = [[4, 4, 2, 1], [8, 4, 2, 1]];

const MOOD_MOTION: Record<MascotMood, string> = {
  happy: "motion-safe:animate-koin-bob",
  worried: "motion-safe:animate-koin-shake",
  sleepy: "motion-safe:animate-koin-breathe",
  celebrate: "motion-safe:animate-koin-hop",
};

/** Koin, maskot sprite 8-bit aplikasi. Dekoratif saja. */
export function Mascot({ size = 80, mood = "happy", motion = "none", costume, className }: MascotProps) {
  const worn = useCostume().costume;
  const outfit = costume ?? worn;
  // Di balik kacamata, mata tetap terbuka walau sedang girang
  const eyes = mood === "celebrate" && outfit !== "glasses" ? EYES_HAPPY : EYES_OPEN;
  const full = motion === "full";
  const blinks = motion !== "none" && mood !== "sleepy" && mood !== "celebrate";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", full && MOOD_MOTION[mood], className)}
    >
      {pixelRects(BODY, PALETTE, "b")}
      {outfit === "glasses" && <CostumeSprite id="glasses" />}
      {mood === "worried" && draw(BROWS_WORRIED, "w")}

      {mood === "sleepy" ? (
        draw(EYES_SHUT, "s")
      ) : (
        <>
          <g className={cn(blinks && "motion-safe:animate-koin-blink")}>{draw(eyes, "e")}</g>
          {/* Kedip: mata terbuka hilang sekejap, garis mata tertutup muncul */}
          {blinks && <g className="opacity-0 motion-safe:animate-koin-blink-shut">{draw(EYES_SHUT, "k")}</g>}
        </>
      )}
      {draw(MOUTH[mood], "m")}
      {outfit !== "glasses" && <CostumeSprite id={outfit} />}

      {/* Efek mood: keringat, zzz, kilau */}
      {full && mood === "worried" && (
        <g className="motion-safe:animate-koin-drip">{draw([[13, 1, 1, 1, PX.cyan], [12, 2, 3, 2, PX.cyan], [12, 2, 1, 1, PX.white]], "d")}</g>
      )}
      {full && mood === "sleepy" && (
        <>
          <g className="motion-safe:animate-koin-zzz">{draw([[12, -1, 3, 1, PX.cyan], [14, 0, 1, 1, PX.cyan], [13, 1, 1, 1, PX.cyan], [12, 2, 3, 1, PX.cyan]], "z")}</g>
          <g className="motion-safe:animate-koin-zzz [animation-delay:1.2s]">{draw([[15, -4, 2, 1, PX.cyan], [15, -3, 1, 1, PX.cyan], [15, -2, 2, 1, PX.cyan]], "y")}</g>
        </>
      )}
      {full && mood === "celebrate" && (
        <>
          <g className="motion-safe:animate-koin-sparkle">
            {draw([[-2, 2, 1, 3, PX.shine], [-3, 3, 3, 1, PX.shine], [15, 8, 1, 3, PX.cyan], [14, 9, 3, 1, PX.cyan]], "x")}
          </g>
          <g className="motion-safe:animate-koin-sparkle [animation-delay:0.3s]">
            {draw([[14, 0, 1, 3, PX.pink], [13, 1, 3, 1, PX.pink], [-1, 11, 2, 2, PX.shine]], "q")}
          </g>
        </>
      )}
    </svg>
  );
}
