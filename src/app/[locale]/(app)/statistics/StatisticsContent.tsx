"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { dailyAllowance } from "@/lib/allowance";
import { localNow, toDateStr } from "@/lib/payday";
import type { RecapCycle } from "@/lib/recap";
import { cn, formatCompact, formatCurrency, formatDate, getPeriodRange } from "@/lib/utils";
import { HpRow, type HpTone } from "@/components/common/HpBar";
import { LogRow } from "@/components/common/LogRow";
import { MascotBubble } from "@/components/common/MascotBubble";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PillTabs } from "@/components/common/PillTabs";
import { PixelIcon } from "@/components/common/pixel";
import { recapFormat } from "@/lib/recap-format";

type Period = "weekly" | "monthly" | "yearly";

export interface StatTransaction {
  id: string;
  type: "income" | "expense" | "transfer";
  amount: number;
  date: string;
  note: string | null;
  category_id: string | null;
  category?: { name: string; color: string | null; icon: string | null } | null;
}

const PERIODS: { value: Period; label: string; noun: string; prev: string }[] = [
  { value: "weekly", label: "Minggu", noun: "minggu ini", prev: "minggu lalu" },
  { value: "monthly", label: "Bulan", noun: "bulan ini", prev: "bulan lalu" },
  { value: "yearly", label: "Tahun", noun: "tahun ini", prev: "tahun lalu" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** Same reference date shifted one period back, for "vs last period" comparisons. */
function previousReference(period: Period, now: Date) {
  if (period === "weekly") return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  if (period === "yearly") return new Date(now.getFullYear() - 1, now.getMonth(), 1);
  return new Date(now.getFullYear(), now.getMonth() - 1, 1);
}

function sumBy(txs: StatTransaction[], type: "income" | "expense") {
  return txs.filter((t) => t.type === type).reduce((sum, t) => sum + Number(t.amount), 0);
}

interface StatisticsContentProps {
  locale: "id" | "en";
  transactions: StatTransaction[];
  payday: number | null;
  /** Siklus tamat yang rekapnya bisa dibuka, yang terbaru dulu. */
  recaps: RecapCycle[];
}

export function StatisticsContent({ locale, transactions, payday, recaps }: StatisticsContentProps) {
  const [period, setPeriod] = useState<Period>("monthly");
  const meta = PERIODS.find((p) => p.value === period)!;

  const stats = useMemo(() => {
    const now = localNow();
    const inRange = (range: { start: string; end: string }) =>
      transactions.filter((t) => t.type !== "transfer" && t.date.slice(0, 10) >= range.start && t.date.slice(0, 10) < range.end);

    const range = getPeriodRange(period, now);
    const current = inRange(range);
    const previous = inRange(getPeriodRange(period, previousReference(period, now)));

    const income = sumBy(current, "income");
    const expense = sumBy(current, "expense");
    const prevIncome = sumBy(previous, "income");
    const prevExpense = sumBy(previous, "expense");

    // Hari yang sudah lewat di periode ini (termasuk hari ini), untuk rata-rata harian
    const start = new Date(`${range.start}T00:00:00`);
    const daysElapsed = Math.max(1, Math.floor((now.getTime() - start.getTime()) / 86_400_000) + 1);

    // Pengeluaran per kategori
    const byCategory = new Map<string, { name: string; value: number; count: number }>();
    for (const t of current) {
      if (t.type !== "expense") continue;
      const key = t.category_id ?? "none";
      const entry = byCategory.get(key) ?? {
        name: t.category?.name ?? "Lainnya",
        value: 0,
        count: 0,
      };
      entry.value += Number(t.amount);
      entry.count += 1;
      byCategory.set(key, entry);
    }
    const categories = Array.from(byCategory.values()).sort((a, b) => b.value - a.value);

    // 6 bulan terakhir (selalu per bulan, apa pun periodenya)
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const r = getPeriodRange("monthly", d);
      const txs = inRange(r);
      return { label: MONTHS[d.getMonth()], income: sumBy(txs, "income"), expense: sumBy(txs, "expense") };
    });

    return { income, expense, prevIncome, prevExpense, daysElapsed, categories, months };
  }, [transactions, period]);

  const change = (curr: number, prev: number) => {
    if (prev <= 0) return null;
    const pct = Math.round(((curr - prev) / prev) * 100);
    return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)}% dari ${meta.prev}`;
  };
  const savingsRate = stats.income > 0 ? Math.round(((stats.income - stats.expense) / stats.income) * 100) : null;
  const top = stats.categories[0];
  const topShare = top && stats.expense > 0 ? Math.round((top.value / stats.expense) * 100) : 0;

  const lines = top
    ? [
        `${top.name} menyedot ${topShare}% pengeluaran ${meta.noun}. ${topShare >= 50 ? `Coba pasang perisai budget ${top.name}, yuk!` : "Pengeluaranmu cukup merata."}`,
        savingsRate === null
          ? `Belum ada pemasukan ${meta.noun}.`
          : savingsRate >= 20
            ? `Kamu menyisakan ${savingsRate}% pemasukan. Target 20% tembus!`
            : `Baru ${Math.max(0, savingsRate)}% pemasukan yang tersisa. Targetnya 20%.`,
      ]
    : [`Belum ada pengeluaran ${meta.noun}.`];

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="Statistik" description="Ke mana saja uangmu pergi." />

      <PillTabs
        className="mt-5"
        label="Periode"
        value={period}
        onChange={setPeriod}
        options={PERIODS.map((p) => ({ value: p.value, label: p.label }))}
      />

      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-2 lg:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <Panel hero tone="green" label={meta.noun} right={`${stats.daysElapsed} hari`}>
            <div className="mt-1.5">
              <LogRow name="Masuk" detail={change(stats.income, stats.prevIncome)} value={`+${formatCurrency(stats.income)}`} valueClassName="text-income" />
              <LogRow name="Keluar" detail={change(stats.expense, stats.prevExpense)} value={`−${formatCurrency(stats.expense)}`} valueClassName="text-expense" />
              <LogRow name="Rasio tabungan" value={savingsRate === null ? "?" : `${savingsRate < 0 ? "−" : ""}${Math.abs(savingsRate)}% / 20%`} valueClassName="text-gold" />
              <LogRow name="Rata-rata keluar per hari" value={formatCurrency(Math.round(stats.expense / stats.daysElapsed))} />
            </div>
          </Panel>

          <MascotBubble mood={top && topShare >= 50 ? "worried" : "happy"} lines={lines} />

          <RecapList locale={locale} recaps={recaps} />

          <section>
            <PixelLabel tone="pink">Paling boros {meta.noun}</PixelLabel>
            {stats.categories.length === 0 ? (
              <p className="mt-1.5 text-muted-foreground">&gt; Belum ada pengeluaran</p>
            ) : (
              <ul className="mt-2.5 flex flex-col gap-3.5">
                {stats.categories.slice(0, 8).map((c) => {
                  const share = (c.value / stats.expense) * 100;
                  return (
                    <li key={c.name}>
                      <HpRow
                        name={c.name}
                        value={<span className="text-foreground">{formatCurrency(c.value)}</span>}
                        percent={share}
                        tone="sky"
                        barLabel={`${c.name}, ${Math.round(share)} persen dari pengeluaran`}
                        note={`${Math.round(share)}% · ${c.count} transaksi`}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <BudgetRule transactions={transactions} payday={payday} />
          <MonthCalendar transactions={transactions} />
          <MonthBars months={stats.months} />
        </div>
      </div>
    </div>
  );
}

/** Rekap bulan-bulan yang sudah tamat; yang ditunda di BASE dibuka lagi dari sini. */
function RecapList({ locale, recaps }: { locale: "id" | "en"; recaps: RecapCycle[] }) {
  const t = useTranslations("recap.list");
  const format = recapFormat(locale);
  if (recaps.length === 0) return null;
  return (
    <section>
      <PixelLabel tone="yellow">{t("title")}</PixelLabel>
      <ul className="mt-1.5">
        {recaps.map((r) => (
          <li key={r.month}>
            <Link
              href={`/statistics/recap?month=${r.month}`}
              aria-label={t("open", { month: format.month(r.month) })}
              className="flex min-h-[36px] items-center gap-2 leading-none hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span aria-hidden="true">&gt;</span>
              <span className="min-w-0 flex-1 truncate">{format.month(r.month)}</span>
              <span className="shrink-0 text-sm text-muted-foreground">
                {format.day(r.start)} – {format.day(r.lastDay)}
              </span>
              <PixelIcon name="right" className="w-2" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Kategori dipetakan dari namanya; yang tidak cocok dihitung sebagai kebutuhan
const WANTS = ["hiburan", "belanja", "hobi", "liburan", "jajan", "keinginan"];
const SAVINGS = ["tabungan", "investasi", "darurat", "saham", "reksa dana"];

/** Aturan 50/30/20 untuk siklus gajian berjalan: tiap bar = terpakai dibanding targetnya. */
function BudgetRule({ transactions, payday }: { transactions: StatTransaction[]; payday: number | null }) {
  const { cycle, transactions: inCycle, income } = dailyAllowance(transactions, payday);
  const totals = { needs: 0, wants: 0, savings: 0 };
  for (const tx of inCycle) {
    if (tx.type !== "expense") continue;
    const name = tx.category?.name.toLowerCase() ?? "";
    const group = SAVINGS.some((k) => name.includes(k)) ? "savings" : WANTS.some((k) => name.includes(k)) ? "wants" : "needs";
    totals[group] += Number(tx.amount);
  }
  const limitTone = (used: number): HpTone => (used < 80 ? "green" : used <= 100 ? "yellow" : "red");
  const rows = [
    { label: "Kebutuhan", target: 50, value: totals.needs, tone: limitTone, hint: ["Masih aman", "Hampir batas", "Lewat target"] },
    { label: "Keinginan", target: 30, value: totals.wants, tone: limitTone, hint: ["Masih aman", "Hampir batas", "Lewat target"] },
    { label: "Tabungan", target: 20, value: totals.savings, tone: (used: number): HpTone => (used >= 100 ? "green" : "sky"), hint: ["Belum sampai target", "Sedikit lagi", "Target tembus"] },
  ];

  return (
    <Panel tone="yellow" label="Progres 50/30/20" right={`Hari ${cycle.dayIndex}/${cycle.length}`}>
      {income === 0 ? (
        <p className="mt-1.5 text-sm normal-case text-muted-foreground">
          Belum ada pemasukan di siklus ini. Catat gajimu dulu supaya targetnya bisa dihitung.
        </p>
      ) : (
        <div className="mt-2.5 flex flex-col gap-3.5">
          {rows.map((row) => {
            const share = (row.value / income) * 100;
            const used = (share / row.target) * 100;
            return (
              <HpRow
                key={row.label}
                name={row.label}
                value={`${Math.round(share)}% / ${row.target}%`}
                percent={used}
                tone={row.tone(used)}
                barLabel={`${row.label}, ${Math.round(share)} persen dari target ${row.target} persen`}
                note={`${formatCurrency(row.value)} · ${row.hint[used < 80 ? 0 : used < 100 ? 1 : 2]}`}
              />
            );
          })}
        </div>
      )}
    </Panel>
  );
}

const WEEKDAYS = ["Sn", "Sl", "Rb", "Km", "Jm", "Sb", "Mg"];

/** Kalender bulan ini: jumlah keluar per hari; ketuk harinya untuk melihat catatannya. */
function MonthCalendar({ transactions }: { transactions: StatTransaction[] }) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const today = localNow();
  const year = today.getFullYear();
  const month = today.getMonth();
  const todayStr = toDateStr(today);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Senin dulu
  const onDay = (day: string) => transactions.filter((tx) => tx.date.slice(0, 10) === day);

  return (
    <section>
      <PixelLabel tone="sky">
        Kalender {MONTHS[month]} {year}
      </PixelLabel>
      <div className="mt-2.5 grid grid-cols-7 gap-1 text-center text-xs leading-none">
        {WEEKDAYS.map((d) => (
          <span key={d} className="pb-1 text-muted-foreground">
            {d}
          </span>
        ))}
        {Array.from({ length: startOffset }, (_, i) => (
          <span key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = toDateStr(new Date(year, month, i + 1));
          const txs = onDay(day);
          const expense = sumBy(txs, "expense");
          const income = sumBy(txs, "income");
          const isToday = day === todayStr;
          return (
            <button
              key={day}
              type="button"
              disabled={txs.length === 0}
              onClick={() => setSelectedDay(day)}
              aria-label={`${i + 1} ${MONTHS[month]}${expense ? `, keluar ${formatCurrency(expense)}` : ""}${income ? `, masuk ${formatCurrency(income)}` : ""}`}
              className={cn(
                "flex h-12 min-w-0 flex-col items-center justify-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                txs.length > 0 ? "bg-segment hover:brightness-110" : "text-muted-foreground",
                isToday && "bg-cartoon-yellow text-ink"
              )}
            >
              <span className="text-sm leading-none">{i + 1}</span>
              {(expense > 0 || income > 0) && (
                <span className={cn("text-[15px] leading-none", isToday ? "text-ink" : expense > 0 ? "text-expense" : "text-income")}>
                  {expense > 0 ? "−" : "+"}
                  {formatCompact(expense || income).replace(/\s/g, "")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedDay && formatDate(selectedDay, "id")}</DialogTitle>
          </DialogHeader>
          <div>
            {selectedDay &&
              onDay(selectedDay).map((tx) => (
                <LogRow
                  key={tx.id}
                  name={tx.note?.trim() || tx.category?.name || "Transfer"}
                  detail={tx.note?.trim() && (tx.category?.name || "Transfer")}
                  value={`${tx.type === "income" ? "+" : tx.type === "expense" ? "−" : ""}${formatCurrency(Number(tx.amount))}`}
                  valueClassName={tx.type === "income" ? "text-income" : tx.type === "expense" ? "text-expense" : "text-signal"}
                />
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

const CELLS = 10;

/** Masuk vs keluar 6 bulan: menara kotak, satu kotak = 10% dari bulan tertinggi. */
function MonthBars({ months }: { months: { label: string; income: number; expense: number }[] }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  const series = [
    { key: "income", label: "Masuk", fill: "bg-cartoon-lime" },
    { key: "expense", label: "Keluar", fill: "bg-cartoon-pink" },
  ] as const;
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3">
        <PixelLabel tone="green">6 bulan terakhir</PixelLabel>
        <div className="flex gap-3.5 text-sm leading-none">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1.5">
              <span aria-hidden="true" className={cn("h-3 w-3 shadow-[0_0_0_2px_#0b0c1f]", s.fill)} /> {s.label}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-2.5 grid grid-cols-6 gap-2 bg-ink p-2.5" aria-hidden="true">
        {months.map((m) => (
          <div key={m.label} className="flex flex-col items-center gap-2">
            <div className="flex w-full justify-center gap-1">
              {series.map((s) => {
                const filled = m[s.key] > 0 ? Math.max(1, Math.round((m[s.key] / max) * CELLS)) : 0;
                return (
                  <div key={s.key} className="flex max-w-[22px] flex-1 flex-col-reverse gap-[2px]" title={`${s.label} ${m.label}: ${formatCurrency(m[s.key])}`}>
                    {Array.from({ length: CELLS }, (_, i) => (
                      <span key={i} className={cn("h-3", i < filled ? s.fill : "bg-[#24264a]")} />
                    ))}
                  </div>
                );
              })}
            </div>
            <span className="text-sm leading-none text-cream">{m.label}</span>
          </div>
        ))}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm text-signal">Lihat angkanya</summary>
        <table className="mt-1.5 w-full text-sm leading-tight">
          <thead className="text-muted-foreground">
            <tr>
              <th className="text-left font-normal">Bulan</th>
              {series.map((s) => (
                <th key={s.key} className="text-right font-normal">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.label}>
                <td>{m.label}</td>
                <td className="text-right">{formatCurrency(m.income)}</td>
                <td className="text-right">{formatCurrency(m.expense)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
