"use client";

import { useState } from "react";
import { LiveMascot } from "@/components/common/LiveMascot";
import type { MascotMood } from "@/components/common/Mascot";
import { PixelIcon } from "@/components/common/pixel";
import { cn } from "@/lib/utils";

/** Kotak dialog game: krem di mode malam, tinta di mode siang. */
export function DialogBox({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("bg-bubble px-3 py-2.5 leading-none text-bubble-foreground shadow-frame", className)} {...props}>
      {children}
    </div>
  );
}

interface MascotBubbleProps {
  mood: MascotMood;
  /** Kalimat pertama tampil duluan; tiap tap Koin ganti ke kalimat berikutnya. */
  lines: string[];
  size?: number;
  className?: string;
}

/** Koin + kotak dialog ala RPG. Tap Koin untuk kalimat berikutnya (panah berkedip kalau masih ada). */
export function MascotBubble({ mood, lines, size = 70, className }: MascotBubbleProps) {
  const [index, setIndex] = useState(0);
  const line = lines[index % lines.length];
  return (
    <div className={cn("flex items-end gap-3 pr-1", className)}>
      <LiveMascot size={size} mood={mood} onTap={() => setIndex((i) => i + 1)} />
      <DialogBox key={index} aria-live="polite" className="relative mb-1 min-w-0 flex-1 motion-safe:animate-koin-pop">
        {line}
        {lines.length > 1 && index < lines.length - 1 && (
          <PixelIcon name="down" className="absolute bottom-1.5 right-2 w-2.5 opacity-60 motion-safe:animate-koin-cursor" />
        )}
      </DialogBox>
    </div>
  );
}
