"use client";

import { useEffect, useState } from "react";
import { Mascot, type MascotMood } from "@/components/common/Mascot";
import type { CostumeId } from "@/lib/costumes";
import { cn } from "@/lib/utils";

const CELEBRATE_EVENT = "koin:celebrate";

/**
 * Bikin semua Koin yang sedang tampil loncat merayakan (mis. setelah transaksi tersimpan),
 * plus getar singkat di HP yang mendukung (Android; iPhone mengabaikannya).
 */
export function celebrateKoin() {
  window.dispatchEvent(new Event(CELEBRATE_EVENT));
  navigator.vibrate?.(18);
}

interface LiveMascotProps {
  size?: number;
  mood?: MascotMood;
  /** Kosong = kostum yang sedang dipakai pengguna. */
  costume?: CostumeId;
  className?: string;
  /** Dipanggil saat Koin di-tap (setelah ia melompat). */
  onTap?: () => void;
  label?: string;
}

/** Koin yang hidup: berkedip, bergerak sesuai mood, melompat saat di-tap, dan ikut merayakan. */
export function LiveMascot({ size = 84, mood = "happy", costume, className, onTap, label = "Sapa Koin" }: LiveMascotProps) {
  // Kunci baru = elemen dipasang ulang = animasi lompat diputar lagi dari awal
  const [jumps, setJumps] = useState(0);
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const celebrate = () => {
      setJumps((n) => n + 1);
      setCelebrating(true);
      clearTimeout(timer);
      timer = setTimeout(() => setCelebrating(false), 1600);
    };
    window.addEventListener(CELEBRATE_EVENT, celebrate);
    return () => {
      window.removeEventListener(CELEBRATE_EVENT, celebrate);
      clearTimeout(timer);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        setJumps((n) => n + 1);
        onTap?.();
      }}
      className={cn("shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      <span key={jumps} className={cn("block origin-bottom", jumps > 0 && "motion-safe:animate-koin-jump")}>
        <Mascot size={size} mood={celebrating ? "celebrate" : mood} costume={costume} motion="full" />
      </span>
    </button>
  );
}
