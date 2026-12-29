import type { Account, Goal, Transaction } from "@/types/domain";
import { dailyAllowance } from "./allowance";
import { addDays, isDateStr, localNow, toDateStr } from "./payday";
import { SAVING_PREFIX, isSaving } from "./saving";

type LeftoverTransaction = Pick<Transaction, "type" | "amount" | "date" | "note">;

/** Sisa jatah kemarin yang ditawarkan untuk ditabung. */
export interface Leftover {
  /** Tanggal kemarin; dipakai menandai tawarannya sudah dijawab. */
  day: string;
  amount: number;
}

/** Dibulatkan turun ke ribuan, supaya setorannya enak dibaca. */
const STEP = 1_000;

/** Jatah hari ini kalau `amount` ditabung sekarang. */
export function allowanceAfterSaving(transactions: LeftoverTransaction[], payday: number | null, amount: number, now: Date = localNow()) {
  return dailyAllowance([...transactions, { type: "expense", amount, date: toDateStr(now), note: SAVING_PREFIX }], payday, now);
}

/**
 * Sisa jatah kemarin, atau null kalau tidak ada yang bisa ditawarkan: kemarin tanpa catatan (mungkin cuma
 * lupa mencatat), jebol, sudah ganti siklus gajian, atau menyimpannya membuat hari ini jebol.
 */
export function yesterdayLeftover(transactions: LeftoverTransaction[], payday: number | null, now: Date = localNow()): Leftover | null {
  const yesterday = addDays(now, -1);
  const day = toDateStr(yesterday);
  const known = transactions.filter((tx) => tx.date.slice(0, 10) <= day);
  if (!known.some((tx) => tx.date.slice(0, 10) === day)) return null;

  const before = dailyAllowance(known, payday, yesterday);
  const amount = Math.floor(before.sisa / STEP) * STEP;
  if (amount <= 0) return null;

  const after = allowanceAfterSaving(transactions, payday, amount, now);
  if (after.broken || toDateStr(after.cycle.start) !== toDateStr(before.cycle.start)) return null;
  return { day, amount };
}

/** Setoran tidak perlu melebihi kekurangan misinya. */
export function depositAmount(amount: number, goal: Pick<Goal, "target_amount" | "current_amount">) {
  return Math.min(amount, Number(goal.target_amount) - Number(goal.current_amount));
}

/**
 * Misi dan dompet yang terpilih duluan: yang dipakai di setoran terakhir. Kalau belum ada, misi dengan tenggat
 * terdekat dan dompet yang paling banyak isinya.
 */
export function suggestDeposit(
  history: Pick<Transaction, "type" | "date" | "note" | "account_id">[],
  goals: Pick<Goal, "id" | "name" | "deadline">[],
  accounts: Pick<Account, "id" | "balance">[]
): { goalId: string | null; accountId: string | null } {
  const last = history.filter(isSaving).sort((a, b) => b.date.localeCompare(a.date))[0];
  const byDeadline = [...goals].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  const byBalance = [...accounts].sort((a, b) => Number(b.balance) - Number(a.balance));
  const goal = goals.find((g) => `${SAVING_PREFIX}${g.name}` === last?.note) ?? byDeadline[0];
  const account = accounts.find((a) => a.id === last?.account_id) ?? byBalance[0];
  return { goalId: goal?.id ?? null, accountId: account?.id ?? null };
}

/** Hari terakhir yang tawarannya sudah dijawab (auth user_metadata.leftover_seen). */
export function readLeftoverSeen(metadata: Record<string, unknown> | null | undefined): string | null {
  const raw = metadata?.leftover_seen;
  return isDateStr(raw) ? raw : null;
}
