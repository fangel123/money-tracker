import { cn } from "@/lib/utils";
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
  className?: string;
}

/** Koin 16×16: o garis, Y emas, H kilap, D bayangan. */
const BODY = [
  ".....oooooo.....",
  "...ooYYYYYYoo...",
  "..oYHHYYYYYYYo..",
  ".oYHHYYYYYYYYDo.",
  ".oYHYYYYYYYYYDo.",
  "oYHYYYYYYYYYYYDo",
  "oYYYYYYYYYYYYYDo",
  "oYYYYYYYYYYYYYDo",
  "oYYYYYYYYYYYYYDo",
  "oYYYYYYYYYYYYYDo",
  "oYYYYYYYYYYYYDDo",
  ".oYYYYYYYYYYYDo.",
  ".oDYYYYYYYYYDDo.",
  "..oDDYYYYYDDDo..",
  "...ooDDDDDDoo...",
  ".....oooooo.....",
];
const PALETTE = { o: PX.ink, Y: PX.coin, H: PX.shine, D: PX.shade };

type Cell = [x: number, y: number, w?: number, h?: number, color?: string];
const draw = (cells: Cell[], key: string) =>
  cells.map(([x, y, w = 1, h = 1, color = PX.ink], i) => <rect key={`${key}${i}`} x={x} y={y} width={w} height={h} fill={color} />);

const EYES_OPEN: Cell[] = [[5, 6, 1, 2], [10, 6, 1, 2]];
const EYES_SHUT: Cell[] = [[4, 7, 3, 1], [9, 7, 3, 1]];
const EYES_HAPPY: Cell[] = [[5, 6], [4, 7], [6, 7], [10, 6], [9, 7], [11, 7]];
const CHEEKS: Cell[] = [[3, 9, 2, 1, PX.pink], [11, 9, 2, 1, PX.pink]];
const MOUTH: Record<MascotMood, Cell[]> = {
  happy: [[6, 9], [9, 9], [7, 10, 2, 1]],
  worried: [[7, 9, 2, 1], [6, 10], [9, 10]],
  sleepy: [[7, 10, 2, 1]],
  celebrate: [[6, 9, 4, 1], [6, 10], [7, 10, 2, 1, PX.red], [9, 10], [7, 11, 2, 1]],
};
const BROWS_WORRIED: Cell[] = [[4, 4, 2, 1], [10, 4, 2, 1]];

const MOOD_MOTION: Record<MascotMood, string> = {
  happy: "motion-safe:animate-koin-bob",
  worried: "motion-safe:animate-koin-shake",
  sleepy: "motion-safe:animate-koin-breathe",
  celebrate: "motion-safe:animate-koin-hop",
};

/** Koin, maskot sprite 8-bit aplikasi. Dekoratif saja. */
export function Mascot({ size = 80, mood = "happy", motion = "none", className }: MascotProps) {
  const full = motion === "full";
  const blinks = motion !== "none" && mood !== "sleepy" && mood !== "celebrate";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("shrink-0 overflow-visible", full && MOOD_MOTION[mood], className)}
    >
      {pixelRects(BODY, PALETTE, "b")}
      {mood !== "sleepy" && draw(CHEEKS, "c")}
      {mood === "worried" && draw(BROWS_WORRIED, "w")}

      {mood === "sleepy" ? (
        draw(EYES_SHUT, "s")
      ) : (
        <>
          <g className={cn(blinks && "motion-safe:animate-koin-blink")}>{draw(mood === "celebrate" ? EYES_HAPPY : EYES_OPEN, "e")}</g>
          {/* Kedip: mata terbuka hilang sekejap, garis mata tertutup muncul */}
          {blinks && <g className="opacity-0 motion-safe:animate-koin-blink-shut">{draw(EYES_SHUT, "k")}</g>}
        </>
      )}
      {draw(MOUTH[mood], "m")}

      {/* Efek mood: keringat, zzz, kilau */}
      {full && mood === "worried" && (
        <g className="motion-safe:animate-koin-drip">{draw([[15, 1, 1, 1, PX.cyan], [14, 2, 3, 2, PX.cyan], [14, 2, 1, 1, PX.white]], "d")}</g>
      )}
      {full && mood === "sleepy" && (
        <>
          <g className="motion-safe:animate-koin-zzz">{draw([[13, -2, 3, 1], [15, -1], [14, 0], [13, 1, 3, 1]], "z")}</g>
          <g className="motion-safe:animate-koin-zzz [animation-delay:1.2s]">{draw([[16, -6, 2, 1], [16, -5], [16, -4, 2, 1]], "y")}</g>
        </>
      )}
      {full && mood === "celebrate" && (
        <>
          <g className="motion-safe:animate-koin-sparkle">
            {draw([[-2, 2, 1, 3, PX.shine], [-3, 3, 3, 1, PX.shine], [17, 9, 1, 3, PX.cyan], [16, 10, 3, 1, PX.cyan]], "x")}
          </g>
          <g className="motion-safe:animate-koin-sparkle [animation-delay:0.3s]">
            {draw([[16, 1, 1, 3, PX.pink], [15, 2, 3, 1, PX.pink], [-2, 12, 2, 2, PX.shine]], "q")}
          </g>
        </>
      )}
    </svg>
  );
}
