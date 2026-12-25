"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowRight, ArrowUp, ArrowDown, AlertTriangle, CalendarClock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Transaction, Account, Budget, Category, User } from "@/types/domain";
import type { MascotMood } from "@/components/common/Mascot";
import { LiveMascot } from "@/components/common/LiveMascot";
import { MascotBubble } from "@/components/common/MascotBubble";
import { CartoonBar } from "@/components/common/HeroCard";
import { PixelCoin } from "@/components/common/pixel";
import { XP_PER_TRANSACTION, levelFromXp, recordStreak } from "@/lib/quest";
import { Sticker, stickerTilt } from "@/components/common/Sticker";
import { CategorySticker } from "@/components/common/CategorySticker";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { getPayCycle, toDateStr } from "@/lib/payday";
import { QuickAdd } from "@/components/dashboard/QuickAdd";
import type { QuickFavorite } from "@/lib/quick-add";

interface DashboardContentProps {
  locale: "id" | "en";
  user: User;
  displayName: string | null;
  transactions: Transaction[];
  accounts: Account[];
  budgets: Budget[];
  categories: Category[];
  budgetAlerts: (Budget & { spent: number; percent: number })[];
  debtReminders: any[];
  /** Tanggal gajian (1–31) dari Pengaturan; null = pakai bulan kalender. */
  payday: number | null;
  favorites: QuickFavorite[];
  /** Jumlah semua catatan sepanjang masa (untuk XP); null kalau gagal dihitung. */
  transactionCount: number | null;
}

const MENU_HREFS = ["/budgets", "/scanner", "/goals", "/debts", "/planner", "/statistics", "/ai-advisor", "/accounts"];
const mainMenuItems = MENU_HREFS.map((href) => NAV_ITEMS.find((item) => item.href === href)!);

const ACCOUNT_COLORS = ["#5ad1ff", "#ffd23f", "#7ef0c8", "#ff6fa1", "#b49cff", "#ff9f43"];

const card = "rounded-cartoon border-3 border-line bg-card shadow-cartoon";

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
  transactionCount,
}: DashboardContentProps) {
  const ct = useTranslations("common");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [leftView, setLeftView] = useState<"recent" | "calendar">("recent");
  const intlLocale = locale === "id" ? "id-ID" : "en-US";

  // Calculate summary
  const currentMonth = new Date().toISOString().slice(0, 7);
  // Kalender tetap per bulan kalender
  const monthlyTransactions = transactions.filter((tx) => tx.date.startsWith(currentMonth));

  // Ringkasan & budget harian per siklus gajian (atau per bulan kalender kalau tanggal gajian belum diatur),
  // supaya gaji tanggal 25 tetap terhitung sampai gajian berikutnya
  const cycle = getPayCycle(
    new Date(),
    payday,
    transactions.filter((tx) => tx.type === "income").map((tx) => ({ date: tx.date, amount: Number(tx.amount) }))
  );
  const cycleStart = toDateStr(cycle.start);
  const cycleEnd = toDateStr(cycle.end);
  const cycleTransactions = transactions.filter((tx) => tx.date.slice(0, 10) >= cycleStart && tx.date.slice(0, 10) < cycleEnd);
  const income = cycleTransactions.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + Number(tx.amount), 0);
  const expense = cycleTransactions.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + Number(tx.amount), 0);
  const periodLabel = payday ? "Siklus gajian ini" : "Bulan ini";
  const nextPaydayLabel = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", { day: "numeric", month: "short" }).format(cycle.end);

  // Sisa uang siklus ini dibagi sisa hari sampai gajian berikutnya (termasuk hari ini)
  const dailyBudgetRemaining = Math.max(0, Math.floor((income - expense) / cycle.daysLeft));

  // Progres Pengeluaran (Needs, Wants, Savings) — mapping sederhana dari nama kategori; sisanya dihitung sebagai kebutuhan
  const wantsKeywords = ["hiburan", "belanja", "hobi", "liburan", "jajan", "keinginan"];
  const savingsKeywords = ["tabungan", "investasi", "darurat", "saham", "reksa dana"];

  let needsTotal = 0;
  let wantsTotal = 0;
  let savingsTotal = 0;

  cycleTransactions.forEach((tx) => {
    if (tx.type === "expense") {
      const catName = categories.find((c) => c.id === tx.category_id)?.name?.toLowerCase() || "";
      if (savingsKeywords.some((k) => catName.includes(k))) {
        savingsTotal += tx.amount;
      } else if (wantsKeywords.some((k) => catName.includes(k))) {
        wantsTotal += tx.amount;
      } else {
        needsTotal += tx.amount;
      }
    }
  });

  const totalBudget = income || 5000000; // Asumsi jika tidak ada pemasukan
  const needsPercent = Math.min(100, Math.round((needsTotal / (totalBudget * 0.5)) * 100)); // Target 50%
  const wantsPercent = Math.min(100, Math.round((wantsTotal / (totalBudget * 0.3)) * 100)); // Target 30%
  const savingsPercent = Math.min(100, Math.round((savingsTotal / (totalBudget * 0.2)) * 100)); // Target 20%

  const progressBars = [
    { label: "Kebutuhan", percent: needsPercent, color: "#b49cff", status: needsPercent < 80 ? "Masih aman" : needsPercent < 100 ? "Hati-hati" : "Melebihi target" },
    { label: "Keinginan", percent: wantsPercent, color: "#ff9f43", status: wantsPercent < 80 ? "Masih aman" : wantsPercent < 100 ? "Hati-hati" : "Melebihi target" },
    { label: "Tabungan", percent: savingsPercent, color: "#7ef0c8", status: savingsPercent > 80 ? "Sangat baik" : "Perlu ditingkatkan" },
  ];

  // Calendar
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const startOffset = firstDay === 0 ? 6 : firstDay - 1; // Monday first
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const currentMonthName = `${monthNames[month]} ${year}`;

  const formatShortCurrency = (amount: number) => {
    if (amount >= 1000000) return `${(amount / 1000000).toFixed(1).replace(/\.0$/, "")}JT`;
    if (amount >= 1000) return `${(amount / 1000).toFixed(0)}RB`;
    return amount.toString();
  };

  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);
  const recentTransactions = transactions.slice(0, 7);

  const hasAlerts = budgetAlerts.length > 0 || debtReminders.length > 0;

  // Mood Koin dari data: rayakan saat gajian, cemas saat jatah habis / budget jebol / utang telat,
  // tidur kalau sudah 3 hari tidak ada catatan, selain itu senang
  const todayStr = toDateStr(today);

  // Toples jatah hari ini: jatah = sisa uang siklus (sebelum jajan hari ini) dibagi sisa hari,
  // lalu dikurangi pengeluaran hari ini. Lewat dari jatah = toples jebol; besok jatahnya menyesuaikan.
  const expenseToday = cycleTransactions
    .filter((tx) => tx.type === "expense" && tx.date.slice(0, 10) === todayStr)
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
  const jatahToday = Math.max(0, Math.floor((income - (expense - expenseToday)) / cycle.daysLeft));
  const sisaToday = jatahToday - expenseToday;
  const jarRatio = jatahToday > 0 ? Math.max(0, sisaToday) / jatahToday : 0;
  const jarBroken = expenseToday > 0 && sisaToday < 0;

  const lastTxDate = transactions[0]?.date.slice(0, 10);
  const daysSinceLastTx = lastTxDate ? Math.round((Date.parse(todayStr) - Date.parse(lastTxDate)) / 86_400_000) : 0;
  const isPaydayToday = Boolean(payday) && cycle.dayIndex === 1 && income > 0;
  const noMoneyLeft = expense > 0 && dailyBudgetRemaining === 0;
  const isTight =
    noMoneyLeft ||
    (expenseToday > 0 && jarRatio < 0.25) ||
    budgetAlerts.some((b) => b.percent >= 100) ||
    debtReminders.some((d) => d.due_date < todayStr);
  const mascotMood: MascotMood = isPaydayToday ? "celebrate" : isTight ? "worried" : daysSinceLastTx >= 3 ? "sleepy" : "happy";
  const jatahLine = `Sisa jatahmu hari ini ${formatCurrency(Math.max(0, sisaToday), "IDR", intlLocale)}.`;
  const mascotLines: string[] = {
    celebrate: ["Gajian! Yeay! HP jatahmu terisi penuh lagi.", "Sisihkan buat tabungan dulu, yuk!", jatahLine],
    worried: [
      noMoneyLeft
        ? "Pengeluaran sudah menyalip pemasukan. Pelan-pelan dulu, ya!"
        : jarBroken
          ? `HP hari ini habis, minus ${formatCurrency(-sisaToday, "IDR", intlLocale)}. Besok jatahnya menyesuaikan, ya.`
          : expenseToday > 0 && jarRatio < 0.25
            ? "HP-mu tinggal sedikit. Pelan-pelan jajannya, ya!"
            : "Ada budget atau utang yang perlu dicek, nih.",
      "Tahan checkout dulu, ya.",
      jatahLine,
    ],
    sleepy: [`Zzz… sudah ${daysSinceLastTx} hari belum ada catatan.`, "Bangunin aku dengan catat jajan, ya!", jatahLine],
    happy: [
      expense === 0
        ? `Suppeeerrr! Belum ada pengeluaran ${payday ? "siklus ini" : "bulan ini"}.`
        : "Sisa jajan hari ini masih aman. Yuk, tahan checkout dulu!",
      jatahLine,
      "Jangan lupa catat jajan, ya!",
      "Hehe, geli!",
    ],
  }[mascotMood];
  const mascotLine = mascotLines[0];

  // Koin Quest: XP dari jumlah catatan, streak dari tanggal catatan, quest harian dari data hari ini
  const xp = (transactionCount ?? transactions.length) * XP_PER_TRANSACTION;
  const { level, xpInLevel, xpForNext } = levelFromXp(xp);
  const streak = recordStreak(transactions.map((tx) => tx.date), today);
  const todayTransactions = transactions.filter((tx) => tx.date.slice(0, 10) === todayStr);
  const hpColor = jarBroken || jarRatio <= 0.25 ? "#ff4f6d" : jarRatio <= 0.5 ? "#ffd23f" : "#5ce07a";
  const playerName = displayName || ct("user");

  return (
    <div className="space-y-5 pb-4 lg:grid lg:grid-cols-4 lg:gap-5 lg:space-y-0">
      <h1 className="sr-only lg:hidden">Dashboard</h1>

      {/* HUD pemain: level & XP (10 XP tiap catatan) + total saldo */}
      <section className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-3 border-line bg-card px-3.5 py-2.5 shadow-cartoon lg:col-span-4 lg:px-5">
        <span className="row-span-2 shrink-0 border-2 border-ink bg-cartoon-pink px-2 py-1.5 font-pixel text-[9px] leading-none text-ink">LV {level}</span>
        <p className="truncate font-pixel text-[10px] uppercase leading-normal">{playerName}</p>
        <Link href="/accounts" className="flex items-center gap-1.5 justify-self-end" aria-label={`Total saldo ${formatCurrency(totalBalance, "IDR", intlLocale)}`}>
          <PixelCoin className="h-4 w-4" />
          <span className="font-display text-xl leading-none dark:text-cartoon-yellow">{new Intl.NumberFormat(intlLocale).format(totalBalance)}</span>
        </Link>
        <div className="col-span-2 flex items-center gap-2" title={`${XP_PER_TRANSACTION} XP tiap catatan`}>
          <div className="min-w-0 flex-1" role="img" aria-label={`XP ${xpInLevel} dari ${xpForNext} menuju level ${level + 1}`}>
            <CartoonBar percent={(xpInLevel / xpForNext) * 100} color="#5ad1ff" className="h-3 gap-px p-[2px]" />
          </div>
          <span className="shrink-0 font-display text-base leading-none text-muted-foreground">
            {xpInLevel}/{xpForNext} XP
          </span>
        </div>
      </section>

      {/* Mascot bubble (mobile) */}
      <MascotBubble mood={mascotMood} lines={mascotLines} className="lg:hidden" />

      {/* Alerts: budget near/over limit & debts due */}
      {hasAlerts && (
        <div className="flex flex-col gap-3 lg:col-span-4 lg:flex-row lg:flex-wrap">
          {budgetAlerts.map((b) => (
            <Link
              key={`budget-${b.id}`}
              href="/budgets"
              className={cn(
                "flex items-center gap-3 rounded-none border-3 border-line p-3.5 text-ink shadow-cartoon-sm transition-transform hover:-translate-y-px lg:min-w-[300px] lg:flex-1",
                b.percent >= 100 ? "bg-cartoon-red" : "bg-cartoon-orange"
              )}
            >
              <AlertTriangle className="h-5 w-5 shrink-0" strokeWidth={2.5} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black">
                  Budget {b.category?.name || "Kategori"} {b.percent >= 100 ? "sudah lewat batas" : "hampir habis"}
                </p>
                <p className="text-xs font-bold">
                  {formatCurrency(b.spent, "IDR", intlLocale)} dari {formatCurrency(b.amount, "IDR", intlLocale)} ({b.percent}%)
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={3} />
            </Link>
          ))}

          {debtReminders.map((d) => {
            const isOverdue = d.due_date < new Date().toISOString().split("T")[0];
            return (
              <Link
                key={`debt-${d.id}`}
                href="/debts"
                className={cn(
                  "flex items-center gap-3 rounded-none border-3 border-line p-3.5 text-ink shadow-cartoon-sm transition-transform hover:-translate-y-px lg:min-w-[300px] lg:flex-1",
                  isOverdue ? "bg-cartoon-red" : "bg-cartoon-yellow"
                )}
              >
                <CalendarClock className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black">
                    {d.type === "payable" ? "Utang" : "Piutang"} &ldquo;{d.name}&rdquo; {isOverdue ? "lewat jatuh tempo" : "segera jatuh tempo"}
                  </p>
                  <p className="text-xs font-bold">
                    Sisa {formatCurrency(d.remaining_amount, "IDR", intlLocale)} • {formatDate(d.due_date, intlLocale)}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={3} />
              </Link>
            );
          })}
        </div>
      )}

      {/* Catat cepat + favorit */}
      <QuickAdd
        className="lg:col-span-4"
        accounts={accounts}
        categories={categories}
        history={transactions}
        initialFavorites={favorites}
      />

      {/* Hero: bar HP jatah hari ini */}
      <section className="relative overflow-hidden border-3 border-line bg-card shadow-cartoon-lg lg:col-span-2">
        <div className="flex items-center justify-between gap-2 border-b-3 border-line bg-primary px-4 py-1.5 text-ink">
          <span className="font-pixel text-[9px] uppercase">Sisa jatah hari ini</span>
          <span className="font-display text-lg leading-none">
            Hari {cycle.dayIndex}/{cycle.length}
          </span>
        </div>
        <div className="flex items-end gap-4 p-4 lg:p-5">
          <div className="min-w-0 flex-1">
            <div role="img" aria-label={jarBroken ? "HP jatah hari ini habis" : `HP jatah hari ini, sisa ${Math.round(jarRatio * 100)}%`}>
              <CartoonBar percent={jarRatio * 100} color={hpColor} className="h-[26px]" />
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <p className={cn("break-words font-display text-[clamp(34px,11vw,48px)] leading-none", jarBroken && "text-expense")}>
                {jarBroken ? "−" : ""}
                {formatCurrency(Math.abs(sisaToday), "IDR", intlLocale)}
              </p>
              <p className="font-display text-xl leading-none text-muted-foreground">/ {formatCurrency(jatahToday, "IDR", intlLocale)} HP</p>
            </div>
            <p className="mt-2 text-sm font-semibold text-muted-foreground">
              {jarBroken
                ? "HP habis! Besok jatahnya menyesuaikan."
                : expenseToday > 0
                  ? `Keluar ${formatCurrency(expenseToday, "IDR", intlLocale)} hari ini`
                  : "Belum ada pengeluaran hari ini"}
            </p>
            <p className="mt-2 hidden text-sm font-semibold lg:block">{mascotLine}</p>
          </div>
          <LiveMascot size={80} mood={mascotMood} className="hidden lg:block" />
        </div>

        {/* Income / expense chips (mobile) */}
        <div className="grid grid-cols-2 gap-2.5 px-4 pb-4 lg:hidden">
          <StatChip label="Masuk" value={formatCurrency(income, "IDR", intlLocale)} color="#7ef0c8" up />
          <StatChip label="Keluar" value={formatCurrency(expense, "IDR", intlLocale)} color="#ff6fa1" />
        </div>
      </section>

      {/* Income / expense cards (desktop) */}
      <StatCard label="Pemasukan" value={formatCurrency(income, "IDR", intlLocale)} note={periodLabel} color="#7ef0c8" up />
      <StatCard
        label="Pengeluaran"
        value={formatCurrency(expense, "IDR", intlLocale)}
        note={income > 0 ? `${Math.round((expense / income) * 100)}% dari pemasukan` : periodLabel}
        color="#ff6fa1"
      />

      {/* Quest harian */}
      <section className={cn(card, "overflow-hidden lg:col-span-2")}>
        <div className="flex items-center justify-between gap-2 border-b-3 border-line bg-cartoon-yellow px-4 py-1.5 text-ink">
          <h2 className="font-pixel text-[9px] uppercase">Quest harian</h2>
          <span className="font-display text-lg leading-none">+{XP_PER_TRANSACTION} XP / catatan</span>
        </div>
        <div className="space-y-3 p-4 lg:p-5">
          <div>
            <div className="flex items-baseline justify-between gap-2 font-display text-xl leading-none">
              <span>Catat 7 hari berturut-turut</span>
              <span className="text-muted-foreground">{Math.min(streak, 7)}/7</span>
            </div>
            <div className="mt-2 grid grid-cols-7 gap-1" role="img" aria-label={`Streak ${streak} hari`}>
              {Array.from({ length: 7 }, (_, i) => (
                <span key={i} className={cn("h-3", i < Math.min(streak, 7) ? "bg-cartoon-yellow shadow-[inset_0_2px_0_rgb(255_255_255/0.5)]" : "bg-segment")} />
              ))}
            </div>
            <p className="mt-1.5 text-xs font-semibold text-muted-foreground">
              {streak === 0 ? "Mulai streak dengan satu catatan hari ini." : streak >= 7 ? `Streak ${streak} hari. Quest selesai!` : `Streak ${streak} hari, lanjutkan!`}
            </p>
          </div>
          <QuestCheck done={todayTransactions.length > 0} label="Catat minimal 1 transaksi hari ini" />
          <QuestCheck done={!jarBroken} label="Jaga HP jatah hari ini tidak habis" />
        </div>
      </section>

      {/* Log hari ini (gaya terminal) */}
      <section className={cn(card, "p-4 lg:col-span-2 lg:p-5")}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-pixel text-[9px] uppercase text-muted-foreground">Log hari ini</h2>
          <Link href="/transactions" className="font-pixel text-[8px] uppercase hover:underline">
            {ct("viewAll")}
          </Link>
        </div>
        {todayTransactions.length === 0 ? (
          <p className="mt-2 flex items-center gap-1.5 font-display text-xl leading-tight text-muted-foreground">
            &gt; belum ada catatan hari ini
            <span aria-hidden="true" className="h-4 w-2 bg-current motion-safe:animate-koin-cursor" />
          </p>
        ) : (
          <ul className="mt-2 font-display text-xl leading-tight">
            {todayTransactions.slice(0, 6).map((tx) => (
              <li key={tx.id} className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate">&gt; {logLabel(tx, accounts, categories)}</span>
                <span className={cn("shrink-0", tx.type === "income" ? "text-income" : tx.type === "expense" ? "text-expense" : "text-muted-foreground")}>
                  {tx.type === "income" ? "+" : tx.type === "expense" ? "−" : ""}
                  {formatCurrency(Number(tx.amount), "IDR", intlLocale)}
                </span>
              </li>
            ))}
            {todayTransactions.length > 6 && <li className="text-muted-foreground">… +{todayTransactions.length - 6} lagi</li>}
          </ul>
        )}
      </section>

      {/* Main menu (mobile — desktop uses the sidebar) */}
      <section className={cn(card, "p-4 lg:hidden")}>
        <h2 className="mb-4 px-1 font-display text-xl font-semibold">Menu Utama</h2>
        <div className="grid grid-cols-4 gap-x-1.5 gap-y-4">
          {mainMenuItems.map((item, i) => (
            <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1.5">
              <Sticker color={item.color} size="lg" tilt={i % 2 === 0 ? -3 : 3} className="shadow-cartoon-sm">
                <item.icon />
              </Sticker>
              <span className="text-center text-xs font-extrabold">{item.label === "Akun" ? "Aset" : item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Left column (desktop): recent transactions / calendar */}
      <section className={cn(card, "hidden p-5 lg:col-span-2 lg:flex lg:flex-col lg:gap-1")}>
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-1 rounded-2xl border-2.5 border-line bg-background p-1">
            {(["recent", "calendar"] as const).map((view) => (
              <button
                key={view}
                onClick={() => setLeftView(view)}
                aria-pressed={leftView === view}
                className={cn(
                  "rounded-xl border-2 px-3 py-1.5 text-sm font-black transition-colors",
                  leftView === view ? "border-ink bg-primary text-ink" : "border-transparent text-foreground"
                )}
              >
                {view === "recent" ? "Transaksi Terbaru" : "Kalender"}
              </button>
            ))}
          </div>
          <Link
            href="/transactions"
            className="rounded-full border-2.5 border-line bg-background px-3 py-1.5 text-sm font-black"
          >
            {ct("viewAll")}
          </Link>
        </div>
        {leftView === "recent" ? (
          recentTransactions.length === 0 ? (
            <p className="py-10 text-center text-sm font-bold text-muted-foreground">Belum ada transaksi bulan ini.</p>
          ) : (
            recentTransactions.map((tx, i) => (
              <TransactionRow key={tx.id} tx={tx} index={i} accounts={accounts} categories={categories} intlLocale={intlLocale} />
            ))
          )
        ) : (
          <CalendarGrid
            monthLabel={currentMonthName}
            year={year}
            month={month}
            today={today}
            daysInMonth={daysInMonth}
            startOffset={startOffset}
            transactions={monthlyTransactions}
            onSelect={setSelectedDay}
            formatShort={formatShortCurrency}
          />
        )}
      </section>

      {/* Right column: progress + accounts */}
      <div className="space-y-5 lg:col-span-2">
        <section className={cn(card, "p-5")}>
          <div className="mb-4 flex items-center gap-3.5">
            <div className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-3 border-line bg-background">
              <span className="font-pixel text-[7px] uppercase leading-none text-muted-foreground">Hari</span>
              <span className="font-display text-lg font-bold leading-none">{cycle.dayIndex}</span>
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold">Progres Pengeluaran</h2>
              <p className="text-xs font-bold text-muted-foreground">
                Hari {cycle.dayIndex} dari {cycle.length}
                {payday ? ` · gajian ${nextPaydayLabel}` : ""} · target 50/30/20
              </p>
            </div>
          </div>
          <div className="space-y-3.5">
            {progressBars.map((bar) => (
              <div key={bar.label}>
                <div className="mb-1.5 flex justify-between text-[13px] font-black">
                  <span>
                    {bar.label} <span className="ml-1 font-bold text-muted-foreground">{bar.status}</span>
                  </span>
                  <span>{bar.percent}%</span>
                </div>
                <CartoonBar percent={bar.percent} color={bar.color} />
              </div>
            ))}
          </div>
        </section>

        <section className={cn(card, "hidden p-5 lg:block")}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Saldo Akun</h2>
            <span className="text-sm font-black">Total {formatCurrency(totalBalance, "IDR", intlLocale)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {accounts.slice(0, 4).map((a, i) => (
              <Link
                key={a.id}
                href="/accounts"
                className="flex items-center gap-2.5 rounded-none border-2.5 border-line bg-background px-3.5 py-3"
              >
                <Sticker color={ACCOUNT_COLORS[i % ACCOUNT_COLORS.length]} size="sm" className="font-display text-base font-bold">
                  {a.name.charAt(0).toUpperCase()}
                </Sticker>
                <div className="min-w-0">
                  <p className="truncate text-xs font-black text-muted-foreground">{a.name}</p>
                  <p className="truncate text-[15px] font-black">{formatCurrency(Number(a.balance), "IDR", intlLocale)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Calendar (mobile) */}
      <section className={cn(card, "p-5 lg:hidden")}>
        <h2 className="mb-1 font-display text-xl font-semibold">Aktivitas Bulan Ini</h2>
        <CalendarGrid
          monthLabel={currentMonthName}
          year={year}
          month={month}
          today={today}
          daysInMonth={daysInMonth}
          startOffset={startOffset}
          transactions={monthlyTransactions}
          onSelect={setSelectedDay}
          formatShort={formatShortCurrency}
        />
      </section>

      {/* Day detail popup */}
      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>{selectedDay && formatDate(selectedDay, intlLocale)}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">
            {selectedDay &&
              monthlyTransactions
                .filter((tx) => tx.date.startsWith(selectedDay))
                .map((tx, i) => (
                  <TransactionRow key={tx.id} tx={tx} index={i} accounts={accounts} categories={categories} intlLocale={intlLocale} />
                ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatChip({ label, value, color, up }: { label: string; value: string; color: string; up?: boolean }) {
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <div className="flex flex-col gap-1 rounded-2xl border-2.5 border-ink bg-card px-3 py-2.5 text-card-foreground">
      <span className="flex items-center gap-1.5 font-pixel text-[8px] uppercase">
        <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink text-ink" style={{ background: color }}>
          <Icon className="h-3 w-3" strokeWidth={3.5} />
        </span>
        {label}
      </span>
      <span className="truncate text-[17px] font-black">{value}</span>
    </div>
  );
}

function StatCard({ label, value, note, color, up }: { label: string; value: string; note: string; color: string; up?: boolean }) {
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <section className={cn(card, "hidden flex-col justify-between p-5 lg:flex")}>
      <div className="flex items-center justify-between">
        <span className="font-pixel text-[9px] uppercase text-muted-foreground">{label}</span>
        <Sticker color={color} size="md" tilt={up ? -4 : 4}>
          <Icon />
        </Sticker>
      </div>
      <span className="truncate font-display text-[30px] font-bold leading-none">{value}</span>
      <span className="self-start rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-black text-ink" style={{ background: color }}>
        {note}
      </span>
    </section>
  );
}

function TransactionRow({
  tx,
  index,
  accounts,
  categories,
  intlLocale,
}: {
  tx: Transaction;
  index: number;
  accounts: Account[];
  categories: Category[];
  intlLocale: string;
}) {
  const category = categories.find((c) => c.id === tx.category_id);
  const account = accounts.find((a) => a.id === tx.account_id);
  const toAccount = accounts.find((a) => a.id === tx.to_account_id);
  const isTransfer = tx.type === "transfer";
  const isIncome = tx.type === "income";
  return (
    <div className="flex items-center gap-3 border-b-2 border-dashed border-divider py-2 last:border-0">
      <CategorySticker category={category} isTransfer={isTransfer} size="sm" tilt={stickerTilt(index)} />
      <span className="w-32 shrink-0 truncate text-sm font-black">
        {isTransfer ? `${account?.name || "?"} → ${toAccount?.name || "?"}` : category?.name || "Kategori"}
      </span>
      <span className="shrink-0 rounded-full border-2 border-line bg-background px-2 text-xs font-black">
        {isTransfer ? "Transfer" : account?.name}
      </span>
      <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-muted-foreground">{tx.note}</span>
      <span
        className={cn(
          "shrink-0 text-right text-sm font-black",
          isTransfer ? "text-foreground" : isIncome ? "text-income" : "text-expense"
        )}
      >
        {isTransfer ? "" : isIncome ? "+" : "−"}
        {formatCurrency(tx.amount, "IDR", intlLocale)}
      </span>
    </div>
  );
}

function CalendarGrid({
  monthLabel,
  year,
  month,
  today,
  daysInMonth,
  startOffset,
  transactions,
  onSelect,
  formatShort,
}: {
  monthLabel: string;
  year: number;
  month: number;
  today: Date;
  daysInMonth: number;
  startOffset: number;
  transactions: Transaction[];
  onSelect: (date: string) => void;
  formatShort: (amount: number) => string;
}) {
  return (
    <div>
      <p className="mb-3 font-pixel text-[9px] uppercase text-muted-foreground">{monthLabel}</p>
      <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-xs font-black text-muted-foreground">
        <div>SN</div><div>SL</div><div>RB</div><div>KM</div><div>JM</div><div>SB</div><div>MG</div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startOffset }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const isToday = day === today.getDate();
          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const dayTxs = transactions.filter((tx) => tx.date.startsWith(dateStr));
          const dayExpense = dayTxs.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0);
          const dayIncome = dayTxs.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0);
          const hasActivity = dayTxs.length > 0;

          return (
            <button
              key={day}
              type="button"
              disabled={!hasActivity}
              onClick={() => hasActivity && onSelect(dateStr)}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm font-black lg:aspect-auto lg:h-11",
                hasActivity ? "cursor-pointer border-2 border-line bg-background hover:bg-accent" : "cursor-default text-muted-foreground/60",
                isToday && "border-3 border-line bg-primary text-ink"
              )}
            >
              <span>{day}</span>
              {hasActivity && (
                <span className={cn("absolute bottom-0.5 text-[8px] leading-none", isToday ? "text-ink" : dayExpense > 0 ? "text-expense" : "text-income")}>
                  {dayExpense > 0 ? `-${formatShort(dayExpense)}` : `+${formatShort(dayIncome)}`}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function QuestCheck({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={cn("flex h-5 w-5 shrink-0 items-center justify-center border-2 border-line", done ? "bg-primary text-ink" : "bg-background")}
        aria-hidden="true"
      >
        {done && (
          <svg viewBox="0 0 7 6" shapeRendering="crispEdges" className="w-3 fill-current">
            <path d="M6 0h1v2H6zM5 2h1v1H5zM4 3h1v1H4zM3 4h1v1H3zM2 5h1v1H2zM1 4h1v1H1zM0 3h1v1H0z" />
          </svg>
        )}
      </span>
      <span className={cn("text-sm font-semibold", done && "text-muted-foreground")}>{label}</span>
      <span className="sr-only">{done ? "(selesai)" : "(belum)"}</span>
    </div>
  );
}

function logLabel(tx: Transaction, accounts: Account[], categories: Category[]) {
  if (tx.type === "transfer") {
    const from = accounts.find((a) => a.id === tx.account_id)?.name ?? "?";
    const to = accounts.find((a) => a.id === tx.to_account_id)?.name ?? "?";
    return `${from} → ${to}`;
  }
  return tx.note?.trim() || categories.find((c) => c.id === tx.category_id)?.name || "Transaksi";
}
