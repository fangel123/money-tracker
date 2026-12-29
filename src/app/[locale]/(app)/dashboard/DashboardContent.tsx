"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { skipLeftover } from "@/app/[locale]/(app)/dashboard/actions";
import { saveRecapSeen } from "@/app/[locale]/(app)/statistics/recap/actions";
import { useRefreshData } from "@/hooks/use-refresh-data";
import { cn, formatCurrency } from "@/lib/utils";
import { dailyAllowance } from "@/lib/allowance";
import type { BossWeek } from "@/lib/boss";
import { newCostume } from "@/lib/costumes";
import type { HeldItem } from "@/lib/held";
import { allowanceAfterSaving, depositAmount, suggestDeposit, type Leftover } from "@/lib/leftover";
import { localNow, toDateStr } from "@/lib/payday";
import { isPassThrough } from "@/lib/split";
import { STREAK_DAYS, XP_PER_STREAK, levelFromXp, recordStreak, streakCells } from "@/lib/quest";
import type { QuickFavorite } from "@/lib/quick-add";
import type { RecapCycle } from "@/lib/recap";
import { recapFormat } from "@/lib/recap-format";
import { isSaving } from "@/lib/saving";
import { checkSpending } from "@/lib/spending-check";
import type { Transaction, Account, Budget, Category, Debt, Goal } from "@/types/domain";
import type { MascotMood } from "@/components/common/Mascot";
import { HpBar, hpTone } from "@/components/common/HpBar";
import { celebrateKoin } from "@/components/common/LiveMascot";
import { LogRow } from "@/components/common/LogRow";
import { MascotBubble } from "@/components/common/MascotBubble";
import { Panel, PixelLabel } from "@/components/common/Panel";
import { PixelCoin, PixelIcon } from "@/components/common/pixel";
import { BossWonDialog } from "@/components/dashboard/BossWonDialog";
import { HeldCard } from "@/components/dashboard/HeldCard";
import { DepositCard, LeftoverCard, type Deposit } from "@/components/dashboard/LeftoverCard";
import { LevelUpDialog } from "@/components/dashboard/LevelUpDialog";
import { QuickAdd } from "@/components/dashboard/QuickAdd";
import { RecapCard } from "@/components/dashboard/RecapCard";

interface DashboardContentProps {
  locale: "id" | "en";
  displayName: string | null;
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  budgetAlerts: (Budget & { spent: number; percent: number })[];
  debtReminders: Debt[];
  /** Tanggal gajian (1–31) dari Pengaturan; null = pakai bulan kalender. */
  payday: number | null;
  favorites: QuickFavorite[];
  /** Total XP dari semua catatan sepanjang masa. */
  xp: number;
  /** Level terakhir yang kostumnya sudah diumumkan. */
  seenLevel: number | null;
  /** Siklus yang baru tamat dan rekapnya belum dibuka. */
  recap: RecapCycle | null;
  /** Barang tahanan yang sudah lewat tiga hari, yang terlama dulu. */
  dueItems: HeldItem[];
  /** Sisa jatah kemarin yang belum dijawab. */
  leftover: Leftover | null;
  /** Misi tabungan yang belum tercapai. */
  goals: Goal[];
  /** Bos mingguan yang baru kalah dan belum diumumkan. */
  bossWin: BossWeek | null;
}

const LOG_LIMIT = 8;

export function DashboardContent({
  locale,
  displayName,
  transactions,
  accounts,
  categories,
  budgetAlerts,
  debtReminders,
  payday,
  favorites,
  xp,
  seenLevel,
  recap,
  dueItems,
  leftover,
  goals,
  bossWin,
}: DashboardContentProps) {
  const ct = useTranslations("common");
  const rt = useTranslations("recap");
  const lt = useTranslations("leftover");
  const ht = useTranslations("held");
  const kt = useTranslations("check.koin");
  const refreshData = useRefreshData();
  const [postponed, setPostponed] = useState(false);
  const recapCycle = postponed ? null : recap;
  const [forgotten, setForgotten] = useState<string[]>([]);
  const [skipped, setSkipped] = useState(false);
  const [deposit, setDeposit] = useState<Deposit | null>(null);
  const [pick, setPick] = useState(() => suggestDeposit(transactions, goals, accounts));
  // Satu hadiah sekaligus: kostum baru diumumkan dulu, baru bos yang kalah
  const [levelSeen, setLevelSeen] = useState(() => seenLevel === null || !newCostume(seenLevel, levelFromXp(xp).level));
  const intlLocale = locale === "id" ? "id-ID" : "en-US";
  const money = (amount: number) => formatCurrency(amount, "IDR", intlLocale);

  const today = localNow();
  const todayStr = toDateStr(today);
  const { cycle, income, expense, expenseToday, jatah, sisa, percent, broken } = dailyAllowance(transactions, payday, today);
  const { level } = levelFromXp(xp);
  const streak = recordStreak(transactions.map((tx) => tx.date), today);
  const cells = streakCells(streak);
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const todayTransactions = transactions.filter((tx) => tx.date.slice(0, 10) === todayStr);

  // Koin mengomentari jajan terakhir hari ini; kalau belum ada, keadaan jatahnya
  const lastExpense = todayTransactions.find((tx) => tx.type === "expense" && !isPassThrough(tx) && !isSaving(tx));
  const lastTxDate = transactions[0]?.date.slice(0, 10);
  const idleDays = lastTxDate ? Math.round((Date.parse(todayStr) - Date.parse(lastTxDate)) / 86_400_000) : 0;
  const isPaydayToday = Boolean(payday) && cycle.dayIndex === 1 && income > 0;
  const overspent = expense > 0 && income - expense <= 0;
  const low = expenseToday > 0 && percent < 25;
  const hit = lastExpense ? `${logLabel(lastExpense, accounts, categories)}! −${money(Number(lastExpense.amount))} HP.\n` : "";

  const mood: MascotMood = isPaydayToday ? "celebrate" : broken || low || overspent ? "worried" : idleDays >= 3 ? "sleepy" : "happy";
  const verdict = broken
    ? "Jatah jebol, besok menyesuaikan."
    : overspent
      ? "Pengeluaran sudah menyalip pemasukan."
      : low
        ? "HP tinggal sedikit, rem dulu!"
        : "Masih aman, lanjutkan.";
  const recapMonth = recapCycle && recapFormat(locale).month(recapCycle.month);
  const firstLine = hit
    ? hit + verdict
    : isPaydayToday
      ? recapCycle
        ? rt("koin.payday")
        : "Gajian! HP terisi penuh.\nSisihkan buat tabungan dulu, yuk!"
      : overspent
        ? "Pengeluaran sudah menyalip pemasukan.\nPelan-pelan dulu, ya."
        : idleDays >= 3
          ? `Zzz… sudah ${idleDays} hari tanpa catatan.\nBangunkan aku, yuk!`
          : income === 0
            ? "Belum ada pemasukan di siklus ini.\nCatat gajimu supaya HP terisi."
            : recapMonth
              ? rt("koin.ready", { month: recapMonth })
              : "HP masih penuh.\nMau jajan apa hari ini?";
  // Paling banyak satu kartu supaya BASE tidak penuh: rekap, lalu barang tahanan, lalu sisa jatah kemarin
  const heldItem = recapCycle ? undefined : dueItems.find((i) => !forgotten.includes(i.id));
  const offer = recapCycle || heldItem || skipped || deposit ? null : leftover;
  const goal = goals.find((g) => g.id === pick.goalId) ?? goals[0] ?? null;
  const offerAmount = offer ? (goal ? depositAmount(offer.amount, goal) : offer.amount) : 0;
  const wallet = accounts.find((a) => a.id === pick.accountId);

  /** Kalimat Koin untuk kartu yang sedang tampil: apa jadinya kalau diikuti. */
  const cardLines = (): { mood: MascotMood; lines: string[] } | null => {
    if (heldItem) {
      const { after, tomorrow, moneyLeft } = checkSpending(transactions, payday, heldItem.amount, today);
      if (after.income === 0) return { mood: "happy", lines: [ht("koin.noIncome")] };
      if (moneyLeft < 0) return { mood: "worried", lines: [ht("koin.short", { amount: money(-moneyLeft) })] };
      if (!after.broken) return { mood: "happy", lines: [ht("koin.fits")] };
      if (!tomorrow) return { mood: "worried", lines: [ht("koin.lastDay")] };
      return { mood: "worried", lines: [ht(payday ? "koin.buyPayday" : "koin.buyMonth", { amount: money(tomorrow.after) })] };
    }
    if (offer) {
      if (!goal) return { mood: "happy", lines: [lt("koin.noGoal", { amount: money(offer.amount) })] };
      const line = lt("koin.offer", { amount: money(allowanceAfterSaving(transactions, payday, offerAmount, today).jatah) });
      const short = wallet && Number(wallet.balance) < offerAmount;
      return { mood: "happy", lines: short ? [line, kt("walletShort", { wallet: wallet.name, amount: money(Number(wallet.balance)) })] : [line] };
    }
    if (deposit) {
      const key = deposit.current >= deposit.target ? "koin.reached" : percent === 100 ? "koin.savedFull" : "koin.saved";
      return { mood: "celebrate", lines: [lt(key, { goal: deposit.goal })] };
    }
    return null;
  };
  const card = cardLines();
  const lines = [
    ...(card?.lines ?? []),
    firstLine,
    broken ? `Lewat ${money(-sisa)} dari jatah hari ini.` : `Sisa jatah hari ini ${money(Math.max(0, sisa))}.`,
    `${cycle.daysLeft} hari lagi sampai ${payday ? "gajian" : "akhir bulan"}.`,
  ];

  // Satu baris peringatan: yang paling mendesak, sisanya dihitung
  const alerts = [
    ...budgetAlerts.map((b) => ({
      danger: b.percent > 100,
      href: "/budgets",
      text: b.percent > 100 ? `Perisai ${b.category?.name ?? "budget"} pecah` : `Perisai ${b.category?.name ?? "budget"} sisa ${Math.max(0, 100 - b.percent)}%`,
    })),
    ...debtReminders.map((d) => {
      const overdue = String(d.due_date) < todayStr;
      return { danger: overdue, href: "/debts", text: `${d.type === "payable" ? "Utang" : "Piutang"} ${d.name} ${overdue ? "lewat tempo" : "segera jatuh tempo"}` };
    }),
  ].sort((a, b) => Number(b.danger) - Number(a.danger));

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="sr-only">Dashboard</h1>
      <LevelUpDialog level={level} seenLevel={seenLevel} onClose={() => setLevelSeen(true)} />
      {bossWin && levelSeen && <BossWonDialog week={bossWin} locale={locale} />}

      {/* HUD pemain */}
      <div className="flex items-center gap-2.5 pl-[3px]">
        <Link href="/quest" className="shrink-0 bg-cartoon-pink px-2 py-1.5 font-pixel text-[10px] leading-none text-ink shadow-frame-sm" aria-label={`Level ${level}`}>
          LV {level}
        </Link>
        <span className="min-w-0 flex-1 truncate font-pixel text-[12px] leading-normal">{displayName?.split(" ")[0] || ct("user")}</span>
        <Link href="/accounts" className="flex shrink-0 items-center gap-2 text-lg leading-none text-gold" aria-label={`Total saldo ${money(totalBalance)}`}>
          <PixelCoin className="h-[22px] w-[22px]" />
          {money(totalBalance)}
        </Link>
      </div>

      <div className="mt-5 grid gap-x-10 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-[22px]">
          <Panel hero tone="green" label="Jatah hari ini" right={`Hari ${cycle.dayIndex}/${cycle.length}`}>
            <HpBar
              size="lg"
              percent={percent}
              tone={broken ? "broken" : hpTone(percent)}
              label={broken ? "Jatah hari ini jebol" : `Sisa jatah ${Math.round(percent)} persen`}
              className="mt-2.5"
            />
            <div className="mt-2 flex items-baseline justify-between gap-3">
              <span className={cn("min-w-0 truncate text-4xl", broken && "text-expense")}>
                {broken && "−"}
                {money(Math.abs(sisa))}
              </span>
              <span className="shrink-0 text-muted-foreground">/ {money(jatah)} HP</span>
            </div>
          </Panel>

          {recapCycle && recapMonth && (
            <RecapCard
              month={recapMonth}
              days={Math.round((Date.parse(recapCycle.end) - Date.parse(recapCycle.start)) / 86_400_000)}
              onLater={() => {
                setPostponed(true);
                toast.success(rt("card.saved"));
                saveRecapSeen(recapCycle.month).catch(() => undefined);
              }}
            />
          )}

          {heldItem && <HeldCard key={heldItem.id} item={heldItem} money={money} onForgotten={() => setForgotten((ids) => [...ids, heldItem.id])} />}

          {offer && (
            <LeftoverCard
              leftover={offer}
              goals={goals}
              accounts={accounts}
              goal={goal}
              accountId={wallet?.id ?? null}
              amount={offerAmount}
              money={money}
              onPick={(next) => setPick((current) => ({ ...current, ...next }))}
              onSaved={(saved) => {
                setDeposit(saved);
                celebrateKoin();
                refreshData();
              }}
              onSkip={() => {
                setSkipped(true);
                skipLeftover(offer.day)
                  .then(refreshData)
                  .catch(() => undefined);
              }}
            />
          )}
          {deposit && !recapCycle && !heldItem && <DepositCard deposit={deposit} money={money} />}

          {/* Kunci baru saat kartunya berganti, supaya Koin mulai lagi dari kalimat pertama */}
          <MascotBubble
            key={heldItem?.id ?? (offer ? "offer" : deposit ? "deposit" : "status")}
            mood={card?.mood ?? mood}
            lines={lines}
            className="whitespace-pre-line"
          />

          {alerts.length > 0 && (
            <Link
              href={alerts[0].href}
              className={cn("-my-1 flex items-center gap-2 leading-none", alerts[0].danger ? "text-expense" : "text-gold")}
            >
              <span aria-hidden="true">!</span>
              <span className="min-w-0 flex-1 truncate">{alerts[0].text}</span>
              {alerts.length > 1 && <span className="shrink-0">+{alerts.length - 1}</span>}
              <PixelIcon name="right" className="w-2" />
            </Link>
          )}

          <Link href="/quest" className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Panel tone="yellow" label="Quest harian" right={<span className="text-gold">+{XP_PER_STREAK} XP</span>} className="py-3">
              <p className="mt-1.5">Catat {STREAK_DAYS} hari berturut-turut</p>
              <div className="mt-1.5 grid grid-cols-7 gap-1" role="img" aria-label={`${cells} dari ${STREAK_DAYS} hari`}>
                {Array.from({ length: STREAK_DAYS }, (_, i) => (
                  <span key={i} className={cn("h-3", i < cells ? "bg-cartoon-yellow" : "bg-segment")} />
                ))}
              </div>
            </Panel>
          </Link>
        </div>

        <div className="mt-5 flex min-w-0 flex-col gap-8 lg:mt-0">
          <section>
            <PixelLabel tone="sky">Log hari ini</PixelLabel>
            <div className="mt-1.5 leading-tight">
              {todayTransactions.length === 0 && <p className="py-0.5 text-muted-foreground">&gt; Belum ada catatan hari ini</p>}
              {todayTransactions.slice(0, LOG_LIMIT).map((tx) => (
                <LogRow
                  key={tx.id}
                  className="py-0"
                  name={logLabel(tx, accounts, categories)}
                  value={`${tx.type === "income" ? "+" : tx.type === "expense" ? "−" : ""}${money(Number(tx.amount))}`}
                  valueClassName={tx.type === "income" ? "text-income" : tx.type === "expense" && !isSaving(tx) ? "text-expense" : "text-signal"}
                />
              ))}
              {todayTransactions.length > LOG_LIMIT && (
                <Link href="/transactions" className="block py-0.5 text-muted-foreground">
                  &gt; … +{todayTransactions.length - LOG_LIMIT} lagi
                </Link>
              )}
            </div>
          </section>

          {/* Hanya desktop: ruang kosong di kanan dipakai untuk siklus & dompet (di HP ada di tab DOMPET dan Statistik) */}
          <section className="hidden lg:block">
            <PixelLabel tone="green">{payday ? "Siklus gajian ini" : "Bulan ini"}</PixelLabel>
            <div className="mt-1.5">
              <LogRow className="py-0.5" name={ct("income")} value={`+${money(income)}`} valueClassName="text-income" />
              <LogRow className="py-0.5" name={ct("expense")} value={`−${money(expense)}`} valueClassName="text-expense" />
            </div>
          </section>
          <section className="hidden lg:block">
            <PixelLabel tone="yellow">Dompet</PixelLabel>
            <div className="mt-1.5">
              {accounts.slice(0, 6).map((a) => (
                <LogRow key={a.id} className="py-0.5" name={a.name} value={formatCurrency(Number(a.balance), a.currency, intlLocale)} valueClassName={Number(a.balance) < 0 ? "text-expense" : "text-gold"} />
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Kolom perintah menempel di atas menu bawah */}
      <div className="sticky bottom-0 z-10 -mx-5 -mb-6 mt-auto lg:-mx-10 lg:-mb-10">
        <QuickAdd
          className="bg-grid px-5 pb-[18px] pt-4 lg:px-10 lg:pb-8"
          accounts={accounts}
          categories={categories}
          history={transactions}
          initialFavorites={favorites}
        />
      </div>
    </div>
  );
}

function logLabel(tx: Transaction, accounts: Account[], categories: Category[]) {
  if (tx.type === "transfer") {
    const from = accounts.find((a) => a.id === tx.account_id)?.name ?? "?";
    const to = accounts.find((a) => a.id === tx.to_account_id)?.name ?? "?";
    return `${from} > ${to}`;
  }
  return tx.note?.trim() || categories.find((c) => c.id === tx.category_id)?.name || "Transaksi";
}
