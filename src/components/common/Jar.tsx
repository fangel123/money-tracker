"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PX, PixelCoin, pixelMask, pixelRects } from "@/components/common/pixel";

interface JarProps {
  /** Isi botol, 0..1. */
  ratio: number;
  /** Jebol: batasnya terlewati (botol retak merah). */
  broken?: boolean;
  /** Warna ramuan; default emas koin. */
  fill?: string;
  /** Warna gabus penutup. */
  lid?: string;
  /** Tampilkan koin di dalam ramuan (matikan untuk botol kecil). */
  coins?: boolean;
  /** Label untuk pembaca layar, mis. "Ramuan Makan, sisa 17%". */
  label?: string;
  /** Duduk di atas gabus (mis. Koin). */
  topper?: ReactNode;
  className?: string;
}

/** Botol ramuan 20×24: o garis, L gabus, g kaca (area isi). */
const FLASK = [
  "......oooooooo......",
  "......oLLLLLLo......",
  "......oLLLLLLo......",
  ".......oooooo.......",
  ".......oggggo.......",
  ".......oggggo.......",
  "....ooooggggoooo....",
  "..ooggggggggggggoo..",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  ".oggggggggggggggggo.",
  "..oggggggggggggggo..",
  "...ooggggggggggoo...",
  ".....oooooooooo.....",
  "....................",
];
// Baris ramuan: dari pangkal leher (baris 6) sampai dasar (baris 21)
const TOP = 6;
const BOTTOM = 22;
/** Urutan koin dari dasar ke atas: koin ke-n tampil kalau sisa ≥ n/10. */
const COINS: [number, number][] = [
  [3, 18], [8, 19], [13, 18], [5, 15], [10, 15], [15, 15], [3, 12], [8, 12], [13, 12], [8, 9],
];
const CRACK: [number, number][] = [[10, 8], [9, 9], [9, 10], [10, 11], [11, 12], [11, 13], [10, 14], [9, 15], [9, 16]];

/**
 * Botol ramuan — bahasa visual Koin Quest untuk "berapa yang tersisa": jatah harian, saldo akun,
 * tabungan, utang. Ramuannya turun patah-patah saat berkurang (satu koin terbang keluar), naik saat
 * bertambah (hujan koin), dan botolnya retak merah kalau jebol. Lebarnya diatur lewat className
 * (mis. w-24); tingginya mengikuti 5:6.
 */
export function Jar({ ratio, broken = false, fill = PX.coin, lid = "#ff9f43", coins = true, label, topper, className }: JarProps) {
  const clipId = useId();
  const level = Math.min(1, Math.max(0, ratio));
  const coinsShown = Math.ceil(level * COINS.length);
  // Permukaan ramuan dibulatkan ke baris piksel
  const rows = BOTTOM - TOP;
  const filledRows = level > 0 ? Math.max(1, Math.round(level * rows)) : 0;
  const surface = BOTTOM - filledRows;

  const previous = useRef(level);
  const [fly, setFly] = useState(0);
  const [rain, setRain] = useState(0);
  useEffect(() => {
    if (level < previous.current - 0.001) setFly((n) => n + 1);
    else if (level > previous.current + 0.001) setRain((n) => n + 1);
    previous.current = level;
  }, [level]);

  const outline = broken ? PX.red : PX.ink;
  return (
    <div className={cn("relative aspect-[5/6] w-28 shrink-0", className)}>
      {topper && <div className="absolute inset-x-0 -top-[38%] flex justify-center">{topper}</div>}
      <span key={fly + rain} className={cn("block h-full w-full", fly + rain > 0 && "motion-safe:animate-koin-wobble")}>
        <svg
          viewBox="0 0 20 24"
          shapeRendering="crispEdges"
          className="h-full w-full overflow-visible"
          role="img"
          aria-label={label ?? `Ramuan, sisa ${Math.round(level * 100)}%`}
        >
          <defs>
            <clipPath id={clipId}>{pixelMask(FLASK, "g")}</clipPath>
          </defs>
          {/* Kaca: terang di mode siang, hampir bening di mode malam */}
          <g className="fill-white/70 dark:fill-white/10">{pixelMask(FLASK, "g", "glass")}</g>
          <g clipPath={`url(#${clipId})`}>
            <g
              style={{ transform: `translateY(${surface}px)`, transition: "transform 0.6s steps(6)" }}
              className="motion-reduce:!transition-none"
            >
              <rect x="0" y="0" width="20" height="24" fill={broken ? PX.broken : fill} />
              {/* Permukaan berkilau */}
              <rect x="0" y="0" width="20" height="1" fill={broken ? PX.red : "#ffffff"} opacity={broken ? 1 : 0.55} />
            </g>
            {coins &&
              !broken &&
              COINS.map(([x, y], i) => (
                <g key={i} style={{ opacity: i < coinsShown ? 1 : 0, transition: "opacity 0.3s steps(2)" }}>
                  <rect x={x + 1} y={y} width="1" height="3" fill={PX.shade} />
                  <rect x={x} y={y + 1} width="3" height="1" fill={PX.shade} />
                  <rect x={x + 1} y={y + 1} width="1" height="1" fill={PX.shine} />
                </g>
              ))}
          </g>
          {pixelRects(FLASK, { o: outline, L: lid }, "f")}
          {/* Kilap kaca di kiri */}
          <rect x="3" y="10" width="1" height="5" fill="#ffffff" opacity="0.8" />
          <rect x="3" y="16" width="1" height="1" fill="#ffffff" opacity="0.8" />
          {broken && CRACK.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={PX.red} />)}
        </svg>
      </span>

      {/* Satu koin terbang keluar saat jajan; hujan koin saat isinya bertambah. Tidak tampil kalau "kurangi gerakan" aktif. */}
      {fly > 0 && (
        <span key={`fly-${fly}`} className="pointer-events-none absolute left-[40%] top-[25%] hidden w-[24%] motion-safe:block motion-safe:animate-koin-fly">
          <PixelCoin className="w-full" />
        </span>
      )}
      {rain > 0 &&
        [18, 38, 58, 28, 48].map((left, i) => (
          <span
            key={`rain-${rain}-${i}`}
            className="pointer-events-none absolute top-[30%] hidden w-[20%] motion-safe:block motion-safe:animate-koin-rain"
            style={{ left: `${left}%`, animationDelay: `${i * 0.08}s` }}
          >
            <PixelCoin className="w-full" />
          </span>
        ))}
    </div>
  );
}
