"use client";

import { useState } from "react";
import { LiveMascot } from "@/components/common/LiveMascot";
import type { MascotMood } from "@/components/common/Mascot";
import { cn } from "@/lib/utils";

interface MascotBubbleProps {
  mood: MascotMood;
  /** Kalimat pertama tampil duluan; tiap tap Koin ganti ke kalimat berikutnya. */
  lines: string[];
  className?: string;
}

export function MascotBubble({ mood, lines, className }: MascotBubbleProps) {
  const [index, setIndex] = useState(0);
  const line = lines[index % lines.length];
  return (
    <div className={cn("flex items-end gap-2.5", className)}>
      <LiveMascot size={80} mood={mood} onTap={() => setIndex((i) => i + 1)} />
      <div
        key={index}
        aria-live="polite"
        className="mb-6 flex min-h-[4.5rem] flex-1 origin-bottom-left items-center rounded-[20px] border-3 border-line bg-card px-3.5 py-3 shadow-cartoon motion-safe:animate-koin-pop"
      >
        <p className="text-sm font-extrabold leading-snug">{line}</p>
      </div>
    </div>
  );
}
