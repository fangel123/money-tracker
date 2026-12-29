"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useRefreshData } from "@/hooks/use-refresh-data";
import type { Recap, RecapDuel, ShieldSuggestion, recapStars } from "@/lib/recap";
import { cn } from "@/lib/utils";
import { PixelLabel } from "@/components/common/Panel";
import { PixelIcon } from "@/components/common/pixel";
import { Button } from "@/components/ui/button";
import { saveRecapSeen } from "./actions";
import { BossStep, DaysStep, DuelStep, FirstRecordStep, StarsStep } from "./RecapSteps";
import { ShieldMission } from "./ShieldMission";
import { recapFormat } from "@/lib/recap-format";

interface RecapContentProps {
  locale: "id" | "en";
  recap: Recap;
  stars: ReturnType<typeof recapStars>;
  /** null = belum ada bulan lalu untuk dilawan. */
  duel: RecapDuel | null;
  previousMonth: string;
  shield: ShieldSuggestion | null;
  /** Batas perisai bulanan yang sudah terpasang untuk kategori misinya. */
  currentShield: number | null;
  /** Rekap terbaru yang belum pernah dibuka: ditandai sudah dilihat, dan selesainya kembali ke BASE. */
  isNew: boolean;
}

const STEPS = 4;

/** Rekap akhir bulan, dibuka layar demi layar seperti tamat satu level. */
export function RecapContent({ locale, recap, stars, duel, previousMonth, shield, currentShield, isNew }: RecapContentProps) {
  const t = useTranslations("recap");
  const router = useRouter();
  const refreshData = useRefreshData();
  const topRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);
  // Nilai saat dibuka; propnya berubah begitu halaman dimuat ulang
  const [fresh] = useState(isNew);
  const format = recapFormat(locale);

  useEffect(() => {
    if (fresh) saveRecapSeen(recap.month).catch(() => undefined);
  }, [fresh, recap.month]);

  const go = (next: number) => {
    setStep(next);
    topRef.current?.scrollIntoView({ block: "end" });
    topRef.current?.focus({ preventScroll: true });
  };
  const close = () => {
    router.push(fresh ? "/dashboard" : "/statistics");
    refreshData();
  };

  const mission = shield && <ShieldMission locale={locale} shield={shield} currentShield={currentShield} month={recap.month} previousMonth={previousMonth} />;

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col">
      <div ref={topRef} tabIndex={-1} className="flex gap-2 outline-none" role="img" aria-label={t("step", { step, total: STEPS })}>
        {Array.from({ length: STEPS }, (_, i) => (
          <span key={i} className={cn("h-2 flex-1 shadow-[0_0_0_2px_#0b0c1f]", i < step ? "bg-cartoon-yellow" : "bg-segment")} />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <PixelLabel as="p" tone="yellow" className="text-[10px]">
            {t("title", { month: format.month(recap.month) })}
          </PixelLabel>
          <span className="text-sm text-muted-foreground">
            {format.day(recap.start)} – {format.day(recap.lastDay)}
          </span>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={t("close")}
          className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PixelIcon name="close" className="w-[15px]" />
        </button>
      </div>

      <div key={step} className="flex flex-1 flex-col motion-safe:animate-koin-page">
        {step === 1 && <StarsStep locale={locale} recap={recap} stars={stars} />}
        {step === 2 && <BossStep locale={locale} recap={recap} />}
        {step === 3 && <DaysStep locale={locale} recap={recap} />}
        {step === STEPS && (duel ? <DuelStep locale={locale} recap={recap} duel={duel} previousMonth={previousMonth} /> : <FirstRecordStep locale={locale} recap={recap} />)}
        {step === STEPS && mission}
      </div>

      <div className="mt-auto flex gap-2.5 pt-6">
        {step > 1 && (
          <Button size="lg" variant="secondary" className="flex-1 px-3 text-[10px]" onClick={() => go(step - 1)}>
            {t("back")}
          </Button>
        )}
        <Button size="lg" className="flex-1 px-3 text-[10px]" onClick={() => (step < STEPS ? go(step + 1) : close())}>
          {t(step === 1 ? "stars.next" : step < STEPS ? "next" : "done")}
        </Button>
      </div>
    </div>
  );
}
