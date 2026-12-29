"use client";

import { useTranslations } from "next-intl";
import type { BossDay } from "@/lib/boss";
import { cn } from "@/lib/utils";
import { PixelIcon } from "@/components/common/pixel";

const CELL: Record<BossDay["state"], string> = {
  safe: "bg-cartoon-lime text-ink",
  broken: "bg-cartoon-pink text-ink",
  empty: "bg-segment text-muted-foreground",
  pending: "bg-segment",
};

/** Senin sampai Minggu melawan bos: centang = aman (kena pukul), silang = jebol. Hari ini diberi bingkai kuning. */
export function BossDays({ days, highlightToday, className }: { days: BossDay[]; highlightToday?: boolean; className?: string }) {
  const t = useTranslations("boss");
  const names = useTranslations("recap")("weekdays").split(" ");
  return (
    <ol className={cn("grid grid-cols-7 gap-2", className)}>
      {days.map(({ date, state, today }, i) => {
        const marked = highlightToday && today;
        return (
          <li key={date} className="flex flex-col items-center gap-[7px] text-center text-xs leading-none">
            <span className={marked ? "text-gold" : "text-muted-foreground"}>{names[i]}</span>
            <span
              className={cn("flex h-[30px] w-full items-center justify-center", CELL[state], marked && "shadow-[0_0_0_3px_rgb(var(--background)),0_0_0_5px_#ffd23f]")}
            >
              {state === "safe" && <PixelIcon name="check" className="w-3.5" />}
              {state === "broken" && <PixelIcon name="close" />}
              {state === "empty" && <span aria-hidden="true">–</span>}
              <span className="sr-only">
                {t(`day.${state}`)}
                {marked && `, ${t("day.today")}`}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
