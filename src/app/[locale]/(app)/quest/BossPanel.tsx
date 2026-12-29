"use client";

import { useTranslations } from "next-intl";
import { HITS_TO_WIN, type BossWeek } from "@/lib/boss";
import { cn } from "@/lib/utils";
import { BossDays } from "@/components/common/BossDays";
import { HpBar } from "@/components/common/HpBar";
import { Mascot } from "@/components/common/Mascot";
import { Monster } from "@/components/common/Monster";
import { PixelLabel } from "@/components/common/Panel";
import { HitMark } from "@/components/common/QuestSprites";

interface BossPanelProps {
  week: BossWeek;
  /** Tanpa pemasukan tidak ada jatah harian, jadi bosnya tidak bisa dipukul. */
  noIncome: boolean;
}

/** Arena bos minggu ini di atas halaman QUEST, dengan tujuh hari di bawahnya. */
export function BossPanel({ week, noIncome }: BossPanelProps) {
  const t = useTranslations("boss");
  const name = t(`names.${week.boss}`);
  const won = week.status === "won";
  const rule = won ? t("rule.won") : noIncome ? t("rule.noIncome") : week.winnable ? t("rule.hits") : t("rule.escaping");

  return (
    <div>
      <section className="relative h-[212px] bg-card text-card-foreground shadow-hud" aria-label={t("arena", { name })}>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[38px] bg-ink" />
        <div className="absolute left-3.5 top-3.5 z-10 w-[176px] max-w-[52%]">
          <PixelLabel as="p" tone="yellow" className="text-[8px]">
            {t("thisWeek")}
          </PixelLabel>
          <h2 className="mt-1.5 font-pixel text-[16px] leading-[1.2] text-expense">{name}</h2>
          <HpBar
            size="lg"
            tone="red"
            segments={HITS_TO_WIN}
            percent={(week.hitsLeft / HITS_TO_WIN) * 100}
            label={t("hp", { left: week.hitsLeft, total: HITS_TO_WIN })}
            className="mt-2.5"
          />
          <p className="mt-[7px] text-sm leading-none text-muted-foreground">
            {won ? t("beaten") : week.winnable || noIncome ? t("hitsLeft", { count: week.hitsLeft }) : t("escaping")}
          </p>
        </div>
        <div className="absolute bottom-[22px] right-4 w-[124px] max-w-[38%]">
          <Monster boss={week.boss} look={won ? "defeated" : "alive"} className="w-full" />
          {week.hits > 0 && !won && <HitMark className="absolute bottom-[40%] right-full mr-0.5 w-[42px] [@media(max-width:374px)]:w-[30px]" />}
        </div>
        <Mascot size={62} mood={won ? "celebrate" : "happy"} motion="full" className="absolute bottom-[22px] left-[17%]" />
      </section>
      <BossDays days={week.days} highlightToday className="mt-[22px]" />
      <p className={cn("mt-3.5 text-sm normal-case", noIncome && !won ? "text-gold" : "text-muted-foreground")}>{rule}</p>
    </div>
  );
}
