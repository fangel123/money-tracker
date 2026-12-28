import type { Transaction } from "@/types/domain";
import { dailyAllowance, type DailyAllowance } from "./allowance";
import { localNow, toDateStr } from "./payday";

type CheckTransaction = Pick<Transaction, "type" | "amount" | "date" | "note">;

export interface SpendingCheck {
  before: DailyAllowance<CheckTransaction>;
  after: DailyAllowance<CheckTransaction>;
  /** Jatah mulai besok dan berlaku berapa hari; null di hari terakhir siklus. */
  tomorrow: { before: number; after: number; days: number } | null;
  /** Uang yang tersisa sampai siklus berakhir kalau jadi beli; bisa negatif. */
  moneyLeft: number;
}

/**
 * Simulasi "Cek Dulu": hitung jatah harian dengan dan tanpa belanja sebesar `amount` hari ini.
 * Tidak menyimpan apa pun.
 */
export function checkSpending(transactions: CheckTransaction[], payday: number | null, amount: number, now: Date = localNow()): SpendingCheck {
  const before = dailyAllowance(transactions, payday, now);
  const after = dailyAllowance([...transactions, { type: "expense", amount, date: toDateStr(now), note: null }], payday, now);
  const days = before.cycle.daysLeft - 1;
  // Selama belanja hari ini masih di dalam jatah, jatah besok tidak berubah. Kalau lewat, sisa uangnya dibagi ulang.
  const next = (a: DailyAllowance<CheckTransaction>) => (a.sisa >= 0 ? a.jatah : Math.max(0, Math.floor((a.income - a.expense) / days)));
  return {
    before,
    after,
    tomorrow: days > 0 ? { before: next(before), after: next(after), days } : null,
    moneyLeft: after.income - after.expense,
  };
}
