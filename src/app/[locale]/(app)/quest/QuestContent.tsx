"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn, formatCurrency } from "@/lib/utils";
import { dailyAllowance } from "@/lib/allowance";
import { COSTUMES } from "@/lib/costumes";
import { localNow, toDateStr } from "@/lib/payday";
import { STREAK_DAYS, XP_PER_STREAK, XP_PER_TRANSACTION, levelFromXp, recordStreak, streakCells } from "@/lib/quest";
import type { Goal, Transaction } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { HpBar, HpRow } from "@/components/common/HpBar";
import { LogRow } from "@/components/common/LogRow";
import { Mascot } from "@/components/common/Mascot";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PixelIcon } from "@/components/common/pixel";

interface QuestContentProps {
  locale: "id" | "en";
  transactions: Pick<Transaction, "type" | "amount" | "date" | "note">[];
  goals: Goal[];
  payday: number | null;
  budgetCount: number;
  brokenBudgets: number;
  xp: number;
}

export function QuestContent({ locale, transactions, goals, payday, budgetCount, brokenBudgets, xp }: QuestContentProps) {
  const t = useTranslations("quest");
  const tc = useTranslations("costumes");
  const today = localNow();
  const todayStr = toDateStr(today);
  const { level, xpInLevel, xpForNext } = levelFromXp(xp);
  const streak = recordStreak(transactions.map((tx) => tx.date), today);
  const cells = streakCells(streak);
  const { broken } = dailyAllowance(transactions, payday, today);
  const recordedToday = transactions.some((tx) => tx.date.slice(0, 10) === todayStr);

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="mt-6 grid gap-x-10 gap-y-7 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-7">
          <Panel hero tone="pink" label={t("level", { level })} right={`${xpInLevel}/${xpForNext} XP`}>
            <HpBar size="lg" tone="sky" percent={(xpInLevel / xpForNext) * 100} label={`${xpInLevel} / ${xpForNext} XP`} className="mt-2.5" />
            <p className="mt-2 text-muted-foreground">{t("toNext", { xp: xpForNext - xpInLevel, level: level + 1 })}</p>
          </Panel>

          <Link href="/quest/costumes" className="-my-2 flex min-h-[44px] items-center gap-3 leading-none hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Mascot size={36} motion="blink" />
            <span className="min-w-0 flex-1 truncate">{tc("title")}</span>
            <span className="text-muted-foreground">
              {COSTUMES.filter((c) => c.level <= level).length}/{COSTUMES.length}
            </span>
            <PixelIcon name="right" className="w-2" />
          </Link>

          <Panel tone="yellow" label={t("daily")} right={<span className="text-gold">+{XP_PER_STREAK} XP</span>}>
            <p className="mt-1.5">{t("weekly")}</p>
            <div className="mt-1.5 grid grid-cols-7 gap-1" role="img" aria-label={`${cells} / ${STREAK_DAYS}`}>
              {Array.from({ length: STREAK_DAYS }, (_, i) => (
                <span key={i} className={cn("h-3", i < cells ? "bg-cartoon-yellow" : "bg-segment")} />
              ))}
            </div>
            <p className="mt-2 text-sm normal-case text-muted-foreground">
              {streak === 0 ? t("streakNone") : cells === STREAK_DAYS ? t("streakDone", { days: streak }) : t("streakGoing", { days: streak })}
            </p>
          </Panel>

          <section>
            <PixelLabel tone="sky">{t("today")}</PixelLabel>
            <ul className="mt-2.5 space-y-2.5">
              <Check done={recordedToday} label={t("recordOne")} reward={`+${XP_PER_TRANSACTION} XP`} />
              <Check done={!broken} label={t("keepHp")} />
              {budgetCount > 0 && <Check done={brokenBudgets === 0} label={t("keepShields")} />}
            </ul>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-7">
          <section>
            <PixelLabel tone="green">{t("goals")}</PixelLabel>
            {goals.length === 0 ? (
              <p className="mt-2 normal-case text-muted-foreground">{t("goalsEmpty")}</p>
            ) : (
              <div className="mt-2.5 flex flex-col gap-3.5">
                {goals.map((g) => {
                  const target = Number(g.target_amount);
                  const left = target - Number(g.current_amount);
                  const percent = target > 0 ? (Number(g.current_amount) / target) * 100 : 0;
                  return (
                    <Link key={g.id} href="/goals" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <HpRow
                        name={g.name}
                        value={left <= 0 ? t("goalDone") : t("goalLeft", { amount: formatCurrency(left, "IDR", locale) })}
                        percent={percent}
                        tone={left <= 0 ? "green" : "sky"}
                        barLabel={`${g.name} ${Math.round(percent)}%`}
                      />
                    </Link>
                  );
                })}
              </div>
            )}
            <Button asChild variant="yellow" className="mt-5 w-full sm:w-auto">
              <Link href="/goals">+ {t("goalNew")}</Link>
            </Button>
          </section>

          <section>
            <PixelLabel>{t("howTitle")}</PixelLabel>
            <div className="mt-1.5">
              <LogRow className="py-0.5" name={t("howRecord")} value={`+${XP_PER_TRANSACTION} XP`} valueClassName="text-gold" />
              <LogRow className="py-0.5" name={t("howStreak")} value={`+${XP_PER_STREAK} XP`} valueClassName="text-gold" />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Check({ done, label, reward }: { done: boolean; label: string; reward?: string }) {
  const t = useTranslations("quest");
  return (
    <li className="flex items-center gap-3 leading-none">
      <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center", done ? "bg-primary text-ink" : "bg-segment")}>
        {done && <PixelIcon name="check" className="w-3.5" />}
      </span>
      <span className={cn("min-w-0 flex-1", done && "text-muted-foreground")}>{label}</span>
      <span className="sr-only">{done ? t("done") : t("todo")}</span>
      {reward && <span className="shrink-0 text-gold">{reward}</span>}
    </li>
  );
}
