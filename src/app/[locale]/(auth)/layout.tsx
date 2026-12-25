import type { ReactNode } from "react";
import { LiveMascot } from "@/components/common/LiveMascot";
import { DialogBox } from "@/components/common/MascotBubble";
import { HpBar } from "@/components/common/HpBar";

const FEATURES = [
  "Catat jajan dalam satu baris",
  "Jatah harian jadi HP yang harus dijaga",
  "Budget jadi perisai, rajin mencatat naik level",
  "Foto struk, langsung jadi catatan",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto grid min-h-[100dvh] w-full max-w-[1080px] content-center gap-10 px-5 py-8 lg:grid-cols-[1fr_440px] lg:items-center lg:gap-20">
      <div>
        <p className="font-pixel text-[28px] leading-none text-gold lg:text-[56px]">Koin</p>
        <p className="mt-3 text-muted-foreground lg:mt-5 lg:text-xl">Catat. Kelola. Naik level.</p>
        <div className="mt-6 flex items-end gap-3 pr-1 lg:mt-10 lg:max-w-md">
          <LiveMascot size={70} className="shrink-0" />
          <DialogBox className="mb-1 flex-1">Player satu, siap jaga HP dompetmu?</DialogBox>
        </div>
        <div className="mt-10 hidden max-w-md lg:block">
          <HpBar size="lg" percent={60} />
          <ul className="mt-6 space-y-2">
            {FEATURES.map((text) => (
              <li key={text}>&gt; {text}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="bg-card p-5 shadow-hud lg:p-7">{children}</div>
    </main>
  );
}
