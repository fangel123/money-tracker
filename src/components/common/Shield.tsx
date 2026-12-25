import { useId } from "react";
import { cn } from "@/lib/utils";
import { PX, pixelMask, pixelRects } from "@/components/common/pixel";

interface ShieldProps {
  /** Sisa kekuatan perisai, 0..1 (sisa budget). */
  ratio: number;
  /** Pecah: batas budget terlewati. */
  broken?: boolean;
  /** Warna isi (warna kategori). */
  color?: string;
  label?: string;
  className?: string;
}

/** Perisai 14×16: o garis, R bingkai baja, g bidang isi. */
const SHIELD = [
  "oooooooooooooo",
  "oRRRRRRRRRRRRo",
  "oRggggggggggRo",
  "oRggggggggggRo",
  "oRggggggggggRo",
  "oRggggggggggRo",
  "oRggggggggggRo",
  "oRggggggggggRo",
  "oRggggggggggRo",
  ".oRggggggggRo.",
  ".oRggggggggRo.",
  "..oRggggggRo..",
  "...oRggggRo...",
  "....oRggRo....",
  ".....oRRo.....",
  "......oo......",
];
const TOP = 2;
const BOTTOM = 14;
const CRACK: [number, number][] = [[7, 2], [7, 3], [6, 4], [6, 5], [7, 6], [8, 7], [8, 8], [7, 9], [6, 10], [6, 11], [7, 12]];

/**
 * Perisai budget: makin banyak dipakai, makin turun isinya. Lewat batas = perisai pecah.
 * Lebar lewat className (mis. w-12); tinggi mengikuti 7:8.
 */
export function Shield({ ratio, broken = false, color = PX.cyan, label, className }: ShieldProps) {
  const clipId = useId();
  const level = Math.min(1, Math.max(0, ratio));
  const rows = BOTTOM - TOP;
  const filled = broken ? rows : level > 0 ? Math.max(1, Math.round(level * rows)) : 0;
  return (
    <svg
      viewBox="0 0 14 16"
      shapeRendering="crispEdges"
      className={cn("aspect-[7/8] w-12 shrink-0", className)}
      role="img"
      aria-label={label ?? (broken ? "Perisai pecah" : `Perisai, sisa ${Math.round(level * 100)}%`)}
    >
      <defs>
        <clipPath id={clipId}>{pixelMask(SHIELD, "g")}</clipPath>
      </defs>
      <g className="fill-segment">{pixelMask(SHIELD, "g", "bg")}</g>
      <g clipPath={`url(#${clipId})`}>
        <g style={{ transform: `translateY(${BOTTOM - filled}px)`, transition: "transform 0.5s steps(5)" }} className="motion-reduce:!transition-none">
          <rect x="0" y="0" width="14" height="16" fill={broken ? PX.broken : color} />
          <rect x="0" y="0" width="14" height="1" fill="#ffffff" opacity={broken ? 0 : 0.5} />
        </g>
      </g>
      {pixelRects(SHIELD, { o: PX.ink, R: broken ? PX.red : PX.steel }, "s")}
      {!broken && <rect x="3" y="3" width="1" height="3" fill="#ffffff" opacity="0.75" />}
      {broken && CRACK.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PX.ink} />)}
    </svg>
  );
}
