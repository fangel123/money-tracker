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

/** Koin + kotak dialog ala RPG. Tap Koin untuk kalimat berikutnya (▼ berkedip kalau masih ada). */
export function MascotBubble({ mood, lines, size = 80, className }: MascotBubbleProps) {
  const [index, setIndex] = useState(0);
  const line = lines[index % lines.length];
  return (
    <div className={cn("flex items-end gap-2.5", className)}>
      <LiveMascot size={size} mood={mood} onTap={() => setIndex((i) => i + 1)} />
      <div
        key={index}
        aria-live="polite"
        className="relative mb-4 flex min-h-[4.5rem] flex-1 origin-bottom-left items-center border-3 border-line bg-card px-3.5 py-3 pr-7 shadow-cartoon motion-safe:animate-koin-pop"
      >
        <p className="text-sm font-semibold leading-snug">{line}</p>
        {lines.length > 1 && (
          <svg
            viewBox="0 0 5 3"
            shapeRendering="crispEdges"
            aria-hidden="true"
            className="absolute bottom-2 right-2.5 w-2.5 fill-muted-foreground motion-safe:animate-koin-cursor"
          >
            <path d="M0 0h5v1H0zM1 1h3v1H1zM2 2h1v1H2z" />
          </svg>
        )}
      </div>
    </div>
  );
}
