import type { Transaction } from "@/types/domain";
import { getPayCycle, localNow, toDateStr, type PayCycle } from "./payday";
import { isPassThrough } from "./split";

type AllowanceTransaction = Pick<Transaction, "type" | "amount" | "date" | "note">;

export interface DailyAllowance<T extends AllowanceTransaction = Transaction> {
  cycle: PayCycle;
  /** Transaksi di siklus berjalan, tanpa talangan dan pelunasan piutang. */
  transactions: T[];
  income: number;
  expense: number;
  expenseToday: number;
  /** Jatah hari ini (HP penuh). */
  jatah: number;
  /** Sisa jatah hari ini; negatif kalau jebol. */
  sisa: number;
  /** Sisa dalam persen, 0–100. */
  percent: number;
  broken: boolean;
}

/**
 * Jatah harian = sisa uang siklus gajian (sebelum jajan hari ini) dibagi sisa hari, dikurangi
 * pengeluaran hari ini. Lewat dari jatah = jebol; besok jatahnya menyesuaikan.
 * Tanpa tanggal gajian, siklusnya bulan kalender. Talangan teman dan pelunasannya tidak dihitung.
 */
export function dailyAllowance<T extends AllowanceTransaction>(all: T[], payday: number | null, now: Date = localNow()): DailyAllowance<T> {
  const transactions = all.filter((tx) => !isPassThrough(tx));
  const cycle = getPayCycle(
    now,
    payday,
    transactions.filter((tx) => tx.type === "income").map((tx) => ({ date: tx.date, amount: Number(tx.amount) }))
  );
  const start = toDateStr(cycle.start);
  const end = toDateStr(cycle.end);
  const today = toDateStr(now);
  const inCycle = transactions.filter((tx) => tx.date.slice(0, 10) >= start && tx.date.slice(0, 10) < end);
  const total = (rows: T[], type: Transaction["type"]) =>
    rows.filter((tx) => tx.type === type).reduce((sum, tx) => sum + Number(tx.amount), 0);

  const income = total(inCycle, "income");
  const expense = total(inCycle, "expense");
  const expenseToday = total(inCycle.filter((tx) => tx.date.slice(0, 10) === today), "expense");
  const jatah = Math.max(0, Math.floor((income - (expense - expenseToday)) / cycle.daysLeft));
  const sisa = jatah - expenseToday;
  return {
    cycle,
    transactions: inCycle,
    income,
    expense,
    expenseToday,
    jatah,
    sisa,
    percent: jatah > 0 ? (Math.max(0, sisa) / jatah) * 100 : 0,
    broken: expenseToday > 0 && sisa < 0,
  };
}
