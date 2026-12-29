"use client";

import { useTranslations } from "next-intl";
import { BOSSES, type BossId } from "@/lib/boss";
import { recapFormat } from "@/lib/recap-format";
import { cn } from "@/lib/utils";
import { LogRow } from "@/components/common/LogRow";
import { Monster } from "@/components/common/Monster";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { Trophy } from "@/components/common/QuestSprites";

interface TrophiesContentProps {
  locale: "id" | "en";
  /** Minggu yang sudah ada hasilnya, terbaru dulu. */
  weeks: { boss: BossId; start: string; end: string; won: boolean }[];
}

const HISTORY_LIMIT = 12;

/** Rak piala: bos yang sudah pernah dikalahkan dan hasil tiap minggu. */
export function TrophiesContent({ locale, weeks }: TrophiesContentProps) {
  const t = useTranslations("boss");
  const { range } = recapFormat(locale);
  const wins = weeks.filter((w) => w.won);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("shelf.title")} description={t("shelf.description")} />

      <div className="mt-5 grid gap-x-10 gap-y-[26px] lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-[26px]">
          <Panel hero className="flex items-center gap-4">
            <Trophy earned={wins.length > 0} className="w-[58px]" />
            <div>
              <PixelLabel tone="yellow" className="text-[10px]">
                {t("shelf.won")}
              </PixelLabel>
              <p className="mt-1.5 text-3xl leading-none">
                {wins.length} <span className="text-base text-muted-foreground">{t("shelf.ofWeeks", { count: weeks.length })}</span>
              </p>
            </div>
          </Panel>

          <ul className="grid grid-cols-2 gap-x-[18px] gap-y-4" aria-label={t("shelf.label")}>
            {BOSSES.map((boss) => {
              const count = wins.filter((w) => w.boss === boss).length;
              return (
                <li key={boss} className={cn("flex min-w-0 flex-col items-center px-2 pb-3 pt-[26px] text-center shadow-frame", count > 0 ? "bg-card" : "bg-card/55")}>
                  <Monster boss={boss} look={count > 0 ? "alive" : "unknown"} className="w-[76px]" />
                  <span className={cn("mt-3 leading-none", count === 0 && "text-muted-foreground")}>{count > 0 ? t(`names.${boss}`) : "???"}</span>
                  <span className={cn("mt-[7px] flex items-center gap-2 text-xs leading-none", count > 0 ? "text-gold" : "text-muted-foreground")}>
                    <Trophy earned={count > 0} className="w-[18px]" />
                    {count > 0 ? t("shelf.times", { count }) : t("shelf.notYet")}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <section>
          <PixelLabel tone="sky">{t("shelf.history")}</PixelLabel>
          {weeks.length === 0 && <p className="mt-2 text-sm normal-case text-muted-foreground">{t("shelf.empty")}</p>}
          <div className="mt-1.5">
            {weeks.slice(0, HISTORY_LIMIT).map((w) => (
              <LogRow
                key={w.start}
                className="py-0"
                name={`${t(`names.${w.boss}`)} · ${range(w.start, w.end)}`}
                value={w.won ? t("shelf.resultWon") : t("shelf.resultEscaped")}
                valueClassName={w.won ? "text-income" : "text-expense"}
              />
            ))}
            {weeks.length > HISTORY_LIMIT && <p className="text-muted-foreground">&gt; … {t("shelf.more", { count: weeks.length - HISTORY_LIMIT })}</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
