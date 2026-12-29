import type { Transaction } from "@/types/domain";
import { getPayCycle, localNow, toDateStr, type PayCycle } from "./payday";
import { isSaving } from "./saving";
import { isPassThrough } from "./split";

type AllowanceTransaction = Pick<Transaction, "type" | "amount" | "date" | "note">;

export interface DailyAllowance<T extends AllowanceTransaction = Transaction> {
  cycle: PayCycle;
  /** Transaksi di siklus berjalan, tanpa talangan dan pelunasan piutang. */
  transactions: T[];
  income: number;
  /** Semua yang keluar, termasuk setoran tabungan. */
  expense: number;
  /** Jajan hari ini, tanpa setoran tabungan. */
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
 * Jatah satu hari di sebuah siklus. `inCycle` = transaksi siklus itu tanpa talangan (lihat isPassThrough),
 * `daysLeft` = sisa hari termasuk hari ini. Dipakai jatah hari ini di BASE dan hari-hari lalu di rekap,
 * supaya "aman" dan "jebol" artinya selalu sama. Setoran tabungan bukan jajan: uangnya keluar dari siklus,
 * jadi jatahnya mengecil sedikit, tapi HP hari itu tidak terpotong.
 */
export function allowanceOn(inCycle: AllowanceTransaction[], date: string, daysLeft: number) {
  const total = (type: Transaction["type"], rows = inCycle) => rows.filter((tx) => tx.type === type).reduce((sum, tx) => sum + Number(tx.amount), 0);

  const income = total("income");
  const expense = total("expense");
  const expenseToday = total("expense", inCycle.filter((tx) => tx.date.slice(0, 10) === date && !isSaving(tx)));
  const jatah = Math.max(0, Math.floor((income - (expense - expenseToday)) / daysLeft));
  const sisa = jatah - expenseToday;
  return {
    income,
    expense,
    expenseToday,
    jatah,
    sisa,
    percent: jatah > 0 ? (Math.max(0, sisa) / jatah) * 100 : 0,
    broken: expenseToday > 0 && sisa < 0,
  };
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
  const inCycle = transactions.filter((tx) => tx.date.slice(0, 10) >= start && tx.date.slice(0, 10) < end);
  return { cycle, transactions: inCycle, ...allowanceOn(inCycle, toDateStr(now), cycle.daysLeft) };
}
