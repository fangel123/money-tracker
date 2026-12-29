import type { Transaction } from "@/types/domain";
import { allowanceOn } from "./allowance";
import { getPayCycle, localNow, toDateStr } from "./payday";
import { isPassThrough } from "./split";

/**
 * Rekap akhir bulan: satu siklus gajian yang sudah tamat, dihitung dari catatan yang sudah ada.
 * Yang disimpan hanya bulan terakhir yang rekapnya sudah dilihat (auth user_metadata.recap_seen).
 */
type CycleTransaction = Pick<Transaction, "type" | "amount" | "date" | "note">;
export type RecapTransaction = CycleTransaction & Pick<Transaction, "category_id"> & { category?: { name: string } | null };

export interface RecapCycle {
  /** Nama rekapnya, "2026-12". */
  month: string;
  /** Hari pertama siklus. */
  start: string;
  lastDay: string;
  /** Hari pertama siklus berikutnya (tidak termasuk). */
  end: string;
  /** Perkiraan gajian yang dipakai jatah harian waktu itu; lebih akhir dari `end` kalau gajinya cair lebih awal. */
  planned: string;
}

/** Di bawah seminggu catatan, rekapnya belum bercerita apa-apa. */
export const MIN_RECORDED_DAYS = 7;
/** Rentang pemasukan yang dipakai mencari hari gajian, sama dengan data di BASE (lihat getRecentData). */
const INCOME_WINDOW_DAYS = 70;

const fromStr = (date: string) => new Date(`${date.slice(0, 10)}T00:00:00`);
const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const daysBetween = (from: string, to: string) => Math.round((fromStr(to).getTime() - fromStr(from).getTime()) / 86_400_000);
const within = (cycle: RecapCycle) => (tx: { date: string }) => tx.date.slice(0, 10) >= cycle.start && tx.date.slice(0, 10) < cycle.end;

/**
 * Nama bulan sebuah siklus. Gajian tanggal 16 ke atas dipakai untuk hidup di bulan depannya (25 Nov = Desember).
 * Tanggal 1–15 memakai bulannya sendiri; siklusnya bisa mulai sampai 9 hari lebih awal (akhir pekan + gaji
 * cair lebih cepat), jadi awalnya digeser dulu supaya tidak terbaca bulan sebelumnya.
 */
function recapMonth(start: Date, payday: number | null) {
  const month = !payday ? start : payday > 15 ? new Date(start.getFullYear(), start.getMonth() + 1, 1) : addDays(start, 9);
  return toDateStr(month).slice(0, 7);
}

/** Siklus yang sudah tamat, yang terbaru dulu. Batasnya sama dengan siklus jatah harian di BASE. */
export function finishedCycles(transactions: CycleTransaction[], payday: number | null, now: Date = localNow(), count = 1): RecapCycle[] {
  const incomes = transactions.filter((tx) => tx.type === "income" && !isPassThrough(tx)).map((tx) => ({ date: tx.date, amount: Number(tx.amount) }));
  const cycleOn = (day: Date) => {
    const from = toDateStr(addDays(day, -INCOME_WINDOW_DAYS));
    const to = toDateStr(day);
    return getPayCycle(day, payday, incomes.filter((i) => i.date.slice(0, 10) >= from && i.date.slice(0, 10) <= to));
  };

  const cycles: RecapCycle[] = [];
  let next = cycleOn(now).start;
  while (cycles.length < count) {
    const { start, end } = cycleOn(addDays(next, -1));
    cycles.push({ month: recapMonth(start, payday), start: toDateStr(start), lastDay: toDateStr(addDays(next, -1)), end: toDateStr(next), planned: toDateStr(end) });
    next = start;
  }
  return cycles;
}

export function isRecapReady(transactions: CycleTransaction[], cycle: RecapCycle) {
  const rows = transactions.filter(within(cycle));
  return new Set(rows.map((tx) => tx.date.slice(0, 10))).size >= MIN_RECORDED_DAYS && rows.some((tx) => tx.type === "expense" && !isPassThrough(tx));
}

export type DayState = "safe" | "broken" | "empty";

export interface RecapCategory {
  id: string | null;
  /** null = tanpa kategori. */
  name: string | null;
  total: number;
  count: number;
  /** Persen dari semua pengeluaran. */
  share: number;
  biggest: { amount: number; date: string };
}

export interface Recap {
  month: string;
  start: string;
  lastDay: string;
  length: number;
  income: number;
  expense: number;
  left: number;
  recordedDays: number;
  safeDays: number;
  brokenDays: number;
  emptyDays: number;
  days: { date: string; state: DayState }[];
  /** Dari yang terbesar. */
  categories: RecapCategory[];
  topDay: { date: string; total: number; items: { name: string | null; amount: number }[]; more: number } | null;
}

const TOP_ITEMS = 3;

export function buildRecap(transactions: RecapTransaction[], cycle: RecapCycle): Recap {
  const all = transactions.filter(within(cycle));
  const recorded = new Set(all.map((tx) => tx.date.slice(0, 10)));
  const own = all.filter((tx) => !isPassThrough(tx));
  const expenses = own.filter((tx) => tx.type === "expense");
  const sum = (rows: RecapTransaction[]) => rows.reduce((total, tx) => total + Number(tx.amount), 0);
  const income = sum(own.filter((tx) => tx.type === "income"));
  const expense = sum(expenses);

  // Putar ulang jatah tiap hari dengan catatan yang sudah ada sampai hari itu
  const length = daysBetween(cycle.start, cycle.end);
  const days = Array.from({ length }, (_, i) => {
    const date = toDateStr(addDays(fromStr(cycle.start), i));
    if (!recorded.has(date)) return { date, state: "empty" as const };
    const known = own.filter((tx) => tx.date.slice(0, 10) <= date);
    const { broken } = allowanceOn(known, date, Math.max(1, daysBetween(date, cycle.planned)));
    return { date, state: broken ? ("broken" as const) : ("safe" as const) };
  });
  const countDays = (state: DayState) => days.filter((d) => d.state === state).length;

  const groups = new Map<string | null, RecapTransaction[]>();
  for (const tx of expenses) groups.set(tx.category_id, [...(groups.get(tx.category_id) ?? []), tx]);
  const categories = [...groups].map(([id, rows]): RecapCategory => {
    const total = sum(rows);
    const biggest = rows.reduce((a, b) => (Number(b.amount) > Number(a.amount) ? b : a));
    return {
      id,
      name: rows[0].category?.name ?? null,
      total,
      count: rows.length,
      share: Math.round((total / expense) * 100),
      biggest: { amount: Number(biggest.amount), date: biggest.date.slice(0, 10) },
    };
  });

  const perDay = days.map(({ date }) => ({ date, rows: expenses.filter((tx) => tx.date.slice(0, 10) === date) }));
  const top = perDay.map((d) => ({ ...d, total: sum(d.rows) })).reduce((a, b) => (b.total > a.total ? b : a), { date: "", rows: [] as RecapTransaction[], total: 0 });

  return {
    month: cycle.month,
    start: cycle.start,
    lastDay: cycle.lastDay,
    length,
    income,
    expense,
    left: income - expense,
    recordedDays: length - countDays("empty"),
    safeDays: countDays("safe"),
    brokenDays: countDays("broken"),
    emptyDays: countDays("empty"),
    days,
    categories: categories.sort((a, b) => b.total - a.total),
    topDay:
      top.total > 0
        ? {
            date: top.date,
            total: top.total,
            items: top.rows
              .map((tx) => ({ name: tx.note?.trim() || tx.category?.name || null, amount: Number(tx.amount) }))
              .sort((a, b) => b.amount - a.amount)
              .slice(0, TOP_ITEMS),
            more: Math.max(0, top.rows.length - TOP_ITEMS),
          }
        : null,
  };
}

/** Tiga bintang: uang bersisa, rajin mencatat (5/6 hari), dan hari aman (4/5 hari). */
export function recapStars(recap: Pick<Recap, "left" | "length" | "recordedDays" | "safeDays">) {
  const goal = (value: number, target: number) => ({ earned: value >= target, target, short: Math.max(0, target - value) });
  const left = { earned: recap.left > 0 };
  const records = goal(recap.recordedDays, Math.round((recap.length * 5) / 6));
  const safe = goal(recap.safeDays, Math.round((recap.length * 4) / 5));
  return { count: [left, records, safe].filter((s) => s.earned).length, left, records, safe };
}

export type BrokenPattern =
  | { kind: "none" | "scattered"; total: number }
  /** weekday: 0 = Minggu. */
  | { kind: "weekend" | "weekday"; count: number; total: number; weekday: number };

/** Kapan biasanya jebol: akhir pekan, satu hari tertentu, atau terpencar. */
export function brokenPattern(days: Recap["days"]): BrokenPattern {
  const perWeekday = Array<number>(7).fill(0);
  for (const d of days) if (d.state === "broken") perWeekday[fromStr(d.date).getDay()]++;
  const total = perWeekday.reduce((a, b) => a + b, 0);
  if (total === 0) return { kind: "none", total };

  const weekend = perWeekday[0] + perWeekday[6];
  if (weekend >= 2 && weekend > total / 2) return { kind: "weekend", count: weekend, total, weekday: perWeekday[6] >= perWeekday[0] ? 6 : 0 };
  const most = Math.max(...perWeekday);
  return most >= 2 ? { kind: "weekday", count: most, total, weekday: perWeekday.indexOf(most) } : { kind: "scattered", total };
}

type DuelResult = "better" | "worse" | "same";

export interface Duel {
  current: number;
  previous: number;
  diff: number;
  result: DuelResult;
}

export interface RecapDuel {
  outcome: "win" | "lose" | "draw";
  /** percent: null kalau bulan lalu tidak ada pengeluaran. */
  expense: Duel & { percent: number | null };
  left: Duel;
  safe: Duel;
  /** Kategori yang paling turun dan paling naik; null kalau tidak ada. */
  saved: { name: string | null; diff: number } | null;
  risen: { name: string | null; diff: number } | null;
}

const duel = (current: number, previous: number, good: 1 | -1): Duel => {
  const diff = current - previous;
  return { current, previous, diff, result: diff === 0 ? "same" : diff * good > 0 ? "better" : "worse" };
};

/** Bulan ini melawan bulan lalu: menang kalau lebih banyak yang membaik daripada yang memburuk. */
export function compareRecaps(current: Recap, previous: Recap): RecapDuel {
  const spending = duel(current.expense, previous.expense, -1);
  const percent = previous.expense > 0 ? Math.round((spending.diff / previous.expense) * 100) : null;
  // −0 dari pembulatan jangan sampai tampil sebagai "turun 0%"
  const expense = percent === 0 ? { ...spending, percent: 0, result: "same" as const } : { ...spending, percent };
  const left = duel(current.left, previous.left, 1);
  const safe = duel(current.safeDays, previous.safeDays, 1);

  const results = [expense, left, safe].map((d) => d.result);
  const score = results.filter((r) => r === "better").length - results.filter((r) => r === "worse").length;

  const changes = new Map<string | null, { name: string | null; diff: number }>();
  for (const c of current.categories) changes.set(c.id, { name: c.name, diff: c.total });
  for (const c of previous.categories) changes.set(c.id, { name: changes.get(c.id)?.name ?? c.name, diff: (changes.get(c.id)?.diff ?? 0) - c.total });
  const sorted = [...changes.values()].sort((a, b) => a.diff - b.diff);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];

  return {
    outcome: score > 0 ? "win" : score < 0 ? "lose" : "draw",
    expense,
    left,
    safe,
    saved: lowest && lowest.diff < 0 ? lowest : null,
    risen: highest && highest.diff > 0 ? highest : null,
  };
}

export interface ShieldSuggestion {
  categoryId: string;
  name: string;
  /** Batas bulanan yang disarankan. */
  amount: number;
  current: number;
  /** Bulan lalu; null = sarannya karena kategori ini terbesar, bukan karena naik. */
  previous: number | null;
  /** Kategori terbesar bulan ini. */
  top: boolean;
}

/** Pengeluaran yang tidak pantas disuruh hemat lewat perisai. */
const ESSENTIAL = /tagihan|cicilan|sewa|\bkost?\b|asuransi|pajak|kesehatan|obat|pendidikan|sekolah|bill|rent|health|education/i;

/** Angka batas yang enak dibaca: kelipatan 50.000, 10.000, atau 5.000 tergantung besarnya. */
function roundLimit(amount: number) {
  const step = amount >= 500_000 ? 50_000 : amount >= 100_000 ? 10_000 : 5_000;
  return Math.round(amount / step) * step;
}

/**
 * Misi bulan depan: perisai untuk kategori yang paling naik (batasnya di tengah-tengah dua bulan, tapi paling
 * banyak memotong seperlima), atau untuk yang terbesar kalau tidak ada yang naik (10% lebih ketat).
 */
export function suggestShield(current: Recap, previous: Recap | null): ShieldSuggestion | null {
  const candidates = current.categories.filter((c): c is RecapCategory & { id: string; name: string } => !!c.id && !!c.name && !ESSENTIAL.test(c.name));
  const suggest = (c: (typeof candidates)[number], raw: number, before: number | null): ShieldSuggestion | null => {
    const amount = roundLimit(raw);
    if (amount <= 0 || amount >= c.total) return null;
    return { categoryId: c.id, name: c.name, amount, current: c.total, previous: before, top: c.id === current.categories[0].id };
  };

  if (previous) {
    const before = (id: string) => previous.categories.find((c) => c.id === id)?.total ?? 0;
    const riser = [...candidates].sort((a, b) => b.total - before(b.id) - (a.total - before(a.id)))[0];
    if (riser && riser.total > before(riser.id)) {
      const suggestion = suggest(riser, Math.max((riser.total + before(riser.id)) / 2, riser.total * 0.8), before(riser.id));
      if (suggestion) return suggestion;
    }
  }
  return candidates[0] ? suggest(candidates[0], candidates[0].total * 0.9, null) : null;
}

export function isRecapMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Bulan terakhir yang rekapnya sudah dibuka atau ditunda; null = belum pernah. */
export function readRecapSeen(metadata: Record<string, unknown> | null | undefined): string | null {
  const raw = metadata?.recap_seen;
  return isRecapMonth(raw) ? raw : null;
}
