"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Halaman baru masuk dengan fade + naik sedikit setiap pindah menu (mati kalau "kurangi gerakan" aktif). */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className={cn("motion-safe:animate-koin-page", className)}>
      {children}
    </div>
  );
}
