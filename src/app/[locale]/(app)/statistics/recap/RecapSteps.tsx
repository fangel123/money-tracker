"use client";

import { useTranslations } from "next-intl";
import { brokenPattern, type DayState, type Duel, type Recap, type RecapDuel, type recapStars } from "@/lib/recap";
import { cn } from "@/lib/utils";
import { HpBar, HpRow } from "@/components/common/HpBar";
import { LiveMascot } from "@/components/common/LiveMascot";
import { LogRow } from "@/components/common/LogRow";
import { Mascot } from "@/components/common/Mascot";
import { MascotBubble } from "@/components/common/MascotBubble";
import { Monster } from "@/components/common/Monster";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PixelIcon, PixelStar } from "@/components/common/pixel";
import { recapFormat } from "@/lib/recap-format";

interface StepProps {
  locale: "id" | "en";
  recap: Recap;
}

function StepTitle({ tone, className, children }: { tone: string; className?: string; children: React.ReactNode }) {
  return <h1 className={cn("mt-3.5 whitespace-pre-line break-words font-pixel text-[18px] leading-[1.35]", tone, className)}>{children}</h1>;
}

/** Layar 1: bulan tamat, dapat sampai tiga bintang. */
export function StarsStep({ locale, recap, stars }: StepProps & { stars: ReturnType<typeof recapStars> }) {
  const t = useTranslations("recap");
  const { money } = recapFormat(locale);
  const goalNote = (goal: { target: number; short: number }) =>
    goal.short > 0 ? t("stars.short", { target: goal.target, count: goal.short }) : t("stars.target", { count: goal.target });
  const rows = [
    {
      earned: stars.left.earned,
      title: t("stars.left"),
      note: recap.income > 0 ? t("stars.from", { amount: money(recap.income) }) : t("stars.noIncome"),
      value: `${recap.left > 0 ? "+" : recap.left < 0 ? "−" : ""}${money(Math.abs(recap.left))}`,
    },
    { earned: stars.records.earned, title: t("stars.records"), note: goalNote(stars.records), value: t("days", { count: recap.recordedDays }) },
    { earned: stars.safe.earned, title: t("stars.safe"), note: goalNote(stars.safe), value: t("days", { count: recap.safeDays }) },
  ];
  const hop = (delay: string) => cn("motion-safe:animate-koin-bob", delay);

  return (
    <>
      <StepTitle tone="text-gold" className="mt-[38px] text-center text-[22px]">
        {t("stars.title")}
      </StepTitle>
      <div className="mt-[34px] flex items-end justify-center gap-3.5" role="img" aria-label={t("stars.label", { count: stars.count })}>
        <PixelStar earned={stars.count >= 1} className={cn("w-[66px]", stars.count >= 1 && hop(""))} />
        <PixelStar earned={stars.count >= 2} className={cn("mb-[18px] w-[78px]", stars.count >= 2 && hop("[animation-delay:-0.5s]"))} />
        <PixelStar earned={stars.count >= 3} className={cn("w-[66px]", stars.count >= 3 && hop(""))} />
      </div>
      <div className="mt-12 flex justify-center">
        <LiveMascot size={104} mood={stars.count >= 2 ? "celebrate" : stars.count === 1 ? "happy" : "worried"} />
      </div>
      <div className="mx-auto mt-3 h-1.5 w-[120px] bg-ink" aria-hidden="true" />

      <Panel hero className="mt-9 flex flex-col gap-4 py-[18px]">
        {rows.map((row) => (
          <div key={row.title} className="flex items-center gap-3">
            <PixelStar earned={row.earned} className="w-[26px]" />
            <div className="min-w-0 flex-1">
              <p className="leading-none">{row.title}</p>
              <p className="mt-[3px] text-xs normal-case leading-none text-muted-foreground">{row.note}</p>
            </div>
            <span className={cn("shrink-0 text-lg leading-none", row.earned ? "text-income" : "text-expense")}>{row.value}</span>
          </div>
        ))}
      </Panel>
    </>
  );
}

const MINIONS = 4;

/** Layar 2: kategori terbesar jadi bos yang dilawan Koin. */
export function BossStep({ locale, recap }: StepProps) {
  const t = useTranslations("recap");
  const { money, day } = recapFormat(locale);
  const [boss, ...rest] = recap.categories;
  const minions = rest.slice(0, MINIONS);
  const name = boss.name ?? t("other");
  const share = (label: string, percent: number) => t("boss.share", { name: label, percent });

  return (
    <>
      <StepTitle tone="text-expense">{`${t("boss.title")}\n${name}`}</StepTitle>
      <div className="relative mt-[18px] h-[222px] bg-card shadow-hud">
        <div className="absolute inset-x-0 bottom-0 h-[42px] bg-ink" aria-hidden="true" />
        <div className="absolute left-3.5 top-3.5 w-[170px]">
          <PixelLabel as="p" className="text-[8px] text-foreground">
            {t("boss.drains", { percent: boss.share })}
          </PixelLabel>
          <HpBar percent={boss.share} tone="red" segments={20} label={share(name, boss.share)} className="mt-1" />
          <p className="mt-2.5 whitespace-nowrap text-3xl text-expense">−{money(boss.total)}</p>
        </div>
        <Monster className="absolute bottom-[26px] right-[18px] w-[38%] max-w-[132px]" />
        <Mascot size={64} mood="worried" motion="full" className="absolute bottom-[26px] left-[22px]" />
      </div>

      <div className="mt-[18px]">
        <LogRow className="py-0" name={t("boss.attacks")} value={t("boss.times", { count: boss.count })} />
        <LogRow className="py-0" name={t("boss.average")} value={money(Math.round(boss.total / boss.count))} />
        <LogRow className="py-0" name={t("boss.biggest")} value={`${money(boss.biggest.amount)} · ${day(boss.biggest.date)}`} valueClassName="text-expense" />
      </div>

      {minions.length > 0 && (
        <section className="mt-[18px]">
          <PixelLabel tone="sky">{t("boss.minions")}</PixelLabel>
          <ul className="mt-2.5 flex flex-col gap-[11px]">
            {minions.map((c) => (
              <li key={c.id ?? "none"}>
                <HpRow
                  name={c.name ?? t("other")}
                  value={
                    <span className="text-foreground">
                      {money(c.total)} <span className="inline-block w-[38px] text-right text-muted-foreground">{c.share}%</span>
                    </span>
                  }
                  percent={c.share}
                  segments={20}
                  tone="sky"
                  barLabel={share(c.name ?? t("other"), c.share)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const DAY_STYLE: Record<DayState, string> = {
  safe: "bg-cartoon-lime text-ink",
  broken: "bg-cartoon-pink text-ink",
  empty: "bg-segment text-muted-foreground",
};

/** Layar 3: hari terboros dan kalender hari aman, jebol, kosong. */
export function DaysStep({ locale, recap }: StepProps) {
  const t = useTranslations("recap");
  const { money, day, dayWithName, weekday } = recapFormat(locale);
  const { topDay, days } = recap;
  const pattern = brokenPattern(days);
  const offset = (new Date(`${recap.start}T00:00:00`).getDay() + 6) % 7; // Senin dulu

  const line =
    recap.income === 0 && pattern.total > 0
      ? t("day.koin.noIncome")
      : "weekday" in pattern
        ? t(`day.koin.${pattern.kind}`, { count: pattern.count, total: pattern.total, day: weekday(pattern.weekday) })
        : pattern.kind === "none"
          ? t("day.koin.none")
          : t(pattern.total <= 2 ? "day.koin.scattered" : "day.koin.many", { total: pattern.total });

  return (
    <>
      <StepTitle tone="text-expense">{t("day.title")}</StepTitle>
      {topDay && (
        <Panel hero className="mt-[18px]">
          <div className="flex items-baseline justify-between gap-3">
            <PixelLabel tone="yellow" className="text-[10px]">
              {dayWithName(topDay.date)}
            </PixelLabel>
            <span className="shrink-0 text-3xl text-expense">−{money(topDay.total)}</span>
          </div>
          <div className="mt-2">
            {topDay.items.map((item, i) => (
              <LogRow key={i} className="py-0" name={item.name ?? t("other")} value={money(item.amount)} />
            ))}
            {topDay.more > 0 && <LogRow className="py-0 text-muted-foreground" name={`… ${t("more", { count: topDay.more })}`} />}
          </div>
        </Panel>
      )}

      <section className="mt-[26px]">
        <PixelLabel tone="sky">{t("day.journey", { count: recap.length })}</PixelLabel>
        <div className="mt-3 grid grid-cols-7 gap-1.5 text-center leading-none">
          {t("weekdays")
            .split(" ")
            .map((name) => (
              <span key={name} className="text-xs leading-none text-muted-foreground" aria-hidden="true">
                {name}
              </span>
            ))}
          {Array.from({ length: offset }, (_, i) => (
            <span key={`empty-${i}`} />
          ))}
          {days.map((d) => (
            <span
              key={d.date}
              role="img"
              aria-label={`${day(d.date)}, ${t(`day.state.${d.state}`)}`}
              className={cn(
                "flex h-[38px] items-center justify-center gap-[5px] text-sm leading-none",
                DAY_STYLE[d.state],
                d.date === topDay?.date && "relative shadow-[0_0_0_3px_#0b0c1f,0_0_0_6px_#ffd23f]"
              )}
            >
              {Number(d.date.slice(8))}
              {d.state === "broken" && <PixelIcon name="close" />}
            </span>
          ))}
        </div>
        <div className="mt-3.5 flex justify-between text-sm leading-none">
          {(["safe", "broken", "empty"] as const).map((state) => (
            <span key={state} className="inline-flex items-center gap-[7px]">
              <span className={cn("h-3 w-3 shadow-[0_0_0_2px_#0b0c1f]", DAY_STYLE[state])} aria-hidden="true" />
              {t(`day.${state}`)} {recap[`${state}Days`]}
            </span>
          ))}
        </div>
      </section>

      <MascotBubble mood={pattern.kind === "none" ? "celebrate" : "worried"} lines={[line]} className="mt-7" />
    </>
  );
}

const DUEL_SEGMENTS = 12;

function DuelRow({ title, verdict, duel, labels, format }: { title: string; verdict: string; duel: Duel; labels: [string, string]; format: (value: number) => string }) {
  const max = Math.max(duel.current, duel.previous, 1);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <PixelLabel className="text-foreground">{title}</PixelLabel>
        <span className={cn("shrink-0 text-sm leading-none", duel.result === "better" ? "text-income" : duel.result === "worse" ? "text-expense" : "text-muted-foreground")}>
          {verdict}
        </span>
      </div>
      {[duel.current, duel.previous].map((value, i) => (
        <div key={i} className={cn("mt-[5px] flex items-center gap-2 text-sm leading-none", i === 1 && "text-muted-foreground")}>
          <span className="w-10 shrink-0">{labels[i]}</span>
          <HpBar percent={(Math.max(0, value) / max) * 100} tone={i === 0 ? "yellow" : "sky"} segments={DUEL_SEGMENTS} className="min-w-0 flex-1" />
          <span className="min-w-[84px] shrink-0 text-right">{format(value)}</span>
        </div>
      ))}
    </div>
  );
}

const OUTCOME_TONE = { win: "text-income", lose: "text-expense", draw: "text-gold" } as const;

/** Layar 4: dibandingkan dengan bulan lalu. */
export function DuelStep({ locale, recap, duel, previousMonth }: StepProps & { duel: RecapDuel; previousMonth: string }) {
  const t = useTranslations("recap");
  const { money, month, monthShort } = recapFormat(locale);
  const signed = (value: number) => `${value < 0 ? "−" : ""}${money(Math.abs(value))}`;
  const verdict = (d: Duel, value: string) => (d.result === "same" ? t("duel.same") : t(d.diff > 0 ? "duel.up" : "duel.down", { value }));
  const labels: [string, string] = [monthShort(recap.month), monthShort(previousMonth)];
  const { expense, left, safe, saved, risen } = duel;

  return (
    <>
      <StepTitle tone={OUTCOME_TONE[duel.outcome]}>
        {`${t(`duel.${duel.outcome}`)}\n${month(previousMonth)}${duel.outcome === "win" ? "!" : ""}`}
      </StepTitle>
      <Panel hero className="mt-[18px] flex flex-col gap-4 py-4">
        <DuelRow
          title={t("duel.expense")}
          verdict={verdict(expense, expense.percent === null ? money(Math.abs(expense.diff)) : `${Math.abs(expense.percent)}%`)}
          duel={expense}
          labels={labels}
          format={money}
        />
        <DuelRow title={t("duel.left")} verdict={verdict(left, money(Math.abs(left.diff)))} duel={left} labels={labels} format={signed} />
        <DuelRow title={t("duel.safe")} verdict={verdict(safe, t("days", { count: Math.abs(safe.diff) }))} duel={safe} labels={labels} format={String} />
      </Panel>
      {(saved || risen) && (
        <div className="mt-6">
          {saved && <LogRow className="py-0" name={t("duel.saved", { name: saved.name ?? t("other") })} value={signed(saved.diff)} valueClassName="text-income" />}
          {risen && <LogRow className="py-0" name={t("duel.risen", { name: risen.name ?? t("other") })} value={`+${money(risen.diff)}`} valueClassName="text-expense" />}
        </div>
      )}
    </>
  );
}

/** Pengganti layar 4 saat belum ada bulan lalu: rekor pertama untuk dikalahkan. */
export function FirstRecordStep({ locale, recap }: StepProps) {
  const t = useTranslations("recap");
  const { money, month } = recapFormat(locale);
  const records = [
    { name: t("duel.left"), value: `${recap.left < 0 ? "−" : ""}${money(Math.abs(recap.left))}`, tone: recap.left < 0 ? "text-expense" : "text-income" },
    { name: t("duel.safe"), value: `${recap.safeDays} / ${recap.length}` },
    { name: t("first.records"), value: `${recap.recordedDays} / ${recap.length}` },
    { name: t("duel.expense"), value: money(recap.expense), tone: "text-expense" },
  ];

  return (
    <>
      <StepTitle tone="text-gold">{t("first.title")}</StepTitle>
      <p className="mt-2 normal-case leading-[1.1] text-muted-foreground">{t("first.subtitle")}</p>
      <Panel hero className="mt-5 flex flex-col gap-[18px] py-[18px]">
        {records.map((r) => (
          <div key={r.name} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2.5 leading-none">
              <PixelIcon name="star" className="w-3.5 text-cartoon-yellow" />
              {r.name}
            </span>
            <span className={cn("shrink-0 text-2xl", r.tone)}>{r.value}</span>
          </div>
        ))}
      </Panel>
      <MascotBubble mood="celebrate" lines={[t("first.koin", { month: month(recap.month, 1) })]} className="mt-[34px]" />
    </>
  );
}
