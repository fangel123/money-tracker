"use client";

import { useState } from "react";
import { LiveMascot } from "@/components/common/LiveMascot";
import type { MascotMood } from "@/components/common/Mascot";
import { cn } from "@/lib/utils";

interface MascotBubbleProps {
  mood: MascotMood;
  /** Kalimat pertama tampil duluan; tiap tap Koin ganti ke kalimat berikutnya. */
  lines: string[];
  size?: number;
  className?: string;
}

/** Koin + gelembung omongan. Tap Koin untuk kalimat berikutnya. */
export function MascotBubble({ mood, lines, size = 80, className }: MascotBubbleProps) {
  const [index, setIndex] = useState(0);
  const line = lines[index % lines.length];
  return (
    <div className={cn("flex items-end gap-2.5", className)}>
      <LiveMascot size={size} mood={mood} onTap={() => setIndex((i) => i + 1)} />
      <div
        key={index}
        aria-live="polite"
        className="mb-4 flex min-h-[4.5rem] flex-1 origin-bottom-left items-center rounded-[20px] border-3 border-line bg-card px-3.5 py-3 shadow-cartoon motion-safe:animate-koin-pop"
      >
        <p className="text-sm font-extrabold leading-snug">{line}</p>
      </div>
    </div>
  );
}
