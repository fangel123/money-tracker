import type { Budget, Transaction } from "@/types/domain";
import { localNow } from "./payday";
import { isPassThrough } from "./split";
import { getPeriodRange } from "./utils";

export type BudgetExpense = Pick<Transaction, "category_id" | "amount" | "date" | "note">;

/**
 * Yang sudah terpakai dari satu budget di periode berjalannya. Tidak disimpan di database; dihitung dari
 * pengeluaran. Talangan untuk teman dilewati karena uangnya akan kembali.
 */
export function budgetSpent(budget: Pick<Budget, "category_id" | "period">, expenses: BudgetExpense[], now: Date = localNow()) {
  const { start, end } = getPeriodRange(budget.period, now);
  return expenses
    .filter((t) => t.category_id === budget.category_id && t.date.slice(0, 10) >= start && t.date.slice(0, 10) < end)
    .filter((t) => !isPassThrough({ type: "expense", note: t.note }))
    .reduce((sum, t) => sum + Number(t.amount), 0);
}

/**
 * Tanggal awal pengeluaran yang perlu diambil supaya semua periode budget bisa dihitung: 1 Januari,
 * atau Senin pekan ini kalau pekannya mulai di tahun lalu.
 */
export function expensesFrom(now: Date = localNow()) {
  const week = getPeriodRange("weekly", now).start;
  const year = getPeriodRange("yearly", now).start;
  return week < year ? week : year;
}
