"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface JarProps {
  /** Isi toples, 0..1. */
  ratio: number;
  /** Jebol: batasnya terlewati (retak merah). */
  broken?: boolean;
  /** Warna isi; default kuning koin. */
  fill?: string;
  /** Warna tutup. */
  lid?: string;
  /** Tampilkan koin di dalam isi (matikan untuk toples kecil). */
  coins?: boolean;
  /** Label untuk pembaca layar, mis. "Toples Makan, sisa 17%". */
  label?: string;
  /** Duduk di atas tutup toples (mis. Koin). */
  topper?: ReactNode;
  className?: string;
}

const BODY = "M15 22 h70 q8 0 8 10 v68 q0 15 -15 15 h-56 q-15 0 -15 -15 v-68 q0 -10 8 -10z";
/** Urutan koin dari dasar ke atas: koin ke-n tampil kalau sisa jatah ≥ n/10. */
const COINS: [number, number][] = [
  [26, 104], [50, 106], [74, 104], [38, 88], [62, 88], [26, 70], [50, 68], [74, 70], [38, 50], [62, 50],
];

function Coin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <circle cx="20" cy="20" r="17" fill="#ffd447" stroke="#1e1b18" strokeWidth="3" />
      <circle cx="20" cy="20" r="10" fill="none" stroke="#e8a900" strokeWidth="2.5" strokeDasharray="3 3" />
    </svg>
  );
}

/**
 * Toples koin — bahasa visual Koin untuk "berapa yang tersisa": jatah harian, budget, saldo
 * akun, tabungan. Isinya turun saat berkurang (satu koin terbang keluar), naik saat bertambah
 * (hujan koin), dan retak merah kalau jebol. Lebarnya diatur lewat className (mis. w-24);
 * tingginya mengikuti 5:6.
 */
export function Jar({ ratio, broken = false, fill = "#ffd447", lid = "#ffb86b", coins = true, label, topper, className }: JarProps) {
  const clipId = useId();
  const level = Math.min(1, Math.max(0, ratio));
  const coinsShown = Math.ceil(level * COINS.length);
  // Permukaan isi: 22 (leher toples) saat penuh, 115 (dasar) saat kosong
  const surface = 22 + 93 * (1 - level);

  const previous = useRef(level);
  const [fly, setFly] = useState(0);
  const [rain, setRain] = useState(0);
  useEffect(() => {
    if (level < previous.current - 0.001) setFly((n) => n + 1);
    else if (level > previous.current + 0.001) setRain((n) => n + 1);
    previous.current = level;
  }, [level]);

  const stroke = broken ? "#d8344e" : "#1e1b18";
  return (
    <div className={cn("relative aspect-[5/6] w-28 shrink-0", className)}>
      {topper && <div className="absolute inset-x-0 -top-[38%] flex justify-center">{topper}</div>}
      <span key={fly + rain} className={cn("block h-full w-full origin-bottom", fly + rain > 0 && "motion-safe:animate-koin-wobble")}>
        <svg viewBox="0 0 100 120" className="h-full w-full overflow-visible" role="img" aria-label={label ?? `Toples, sisa ${Math.round(level * 100)}%`}>
          <defs>
            <clipPath id={clipId}>
              <path d={BODY} />
            </clipPath>
          </defs>
          <rect x="28" y="4" width="44" height="14" rx="5" fill={lid} stroke="#1e1b18" strokeWidth="4" />
          {/* Kaca: terang di mode terang, hampir bening di mode gelap supaya tidak terlihat "terisi" */}
          <path d={BODY} className="fill-white/60 dark:fill-white/10" />
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="0"
              y="0"
              width="100"
              height="120"
              fill={fill}
              style={{ transform: `translateY(${surface}px)`, transition: "transform 0.7s cubic-bezier(0.3, 1.3, 0.5, 1)" }}
              className="motion-reduce:!transition-none"
            />
            {coins && COINS.map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="8"
                fill="#ffd447"
                stroke="#e8a900"
                strokeWidth="2.5"
                style={{ opacity: i < coinsShown ? 1 : 0, transition: "opacity 0.4s" }}
              />
            ))}
          </g>
          <path d={BODY} fill="none" stroke={stroke} strokeWidth="4" />
          <path d="M14 36 v40" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
          {broken && (
            <path d="M52 30 l-8 20 l12 9 l-9 22" fill="none" stroke="#d8344e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
      </span>

      {/* Satu koin terbang keluar saat jajan; hujan koin saat jatah bertambah. Tidak tampil kalau "kurangi gerakan" aktif. */}
      {fly > 0 && (
        <span key={`fly-${fly}`} className="pointer-events-none absolute left-[40%] top-[25%] hidden w-[28%] motion-safe:block motion-safe:animate-koin-fly">
          <Coin />
        </span>
      )}
      {rain > 0 &&
        [18, 38, 58, 28, 48].map((left, i) => (
          <span
            key={`rain-${rain}-${i}`}
            className="pointer-events-none absolute top-[30%] hidden w-[22%] motion-safe:block motion-safe:animate-koin-rain"
            style={{ left: `${left}%`, animationDelay: `${i * 0.08}s` }}
          >
            <Coin />
          </span>
        ))}
    </div>
  );
}
