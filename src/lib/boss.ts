import type { Transaction } from "@/types/domain";
import { dailyAllowance } from "./allowance";
import { INCOME_WINDOW_DAYS, addDays, daysBetween, isDateStr, localNow, parseDateStr, toDateStr } from "./payday";
import type { DayState } from "./recap";

/**
 * Bos mingguan: tiap Senin datang satu bos, tiap hari aman memukulnya sekali, lima pukulan mengalahkannya.
 * Semuanya dihitung dari catatan yang sudah ada; yang disimpan hanya kemenangan terakhir yang sudah
 * diumumkan (auth user_metadata.boss_seen).
 */
export type BossTransaction = Pick<Transaction, "type" | "amount" | "date" | "note">;

/** Urutan datangnya. */
export const BOSSES = ["hungry", "coffee", "delivery", "discount"] as const;
export type BossId = (typeof BOSSES)[number];
export const HITS_TO_WIN = 5;

/** Senin giliran bos pertama. */
const FIRST_MONDAY = "2026-12-14";

export interface BossDay {
  date: string;
  /** "pending" = belum selesai, jadi belum dihitung. */
  state: DayState | "pending";
  today: boolean;
}

export interface BossWeek {
  boss: BossId;
  /** Senin dan Minggunya. */
  start: string;
  end: string;
  days: BossDay[];
  hits: number;
  hitsLeft: number;
  status: "fighting" | "won" | "escaped";
  /** Sudah menang, atau lima pukulan masih mungkin tercapai. */
  winnable: boolean;
}

export function mondayOf(date: Date) {
  return toDateStr(addDays(date, -((date.getDay() + 6) % 7)));
}

export function bossOf(monday: string): BossId {
  const weeks = Math.round(daysBetween(FIRST_MONDAY, monday) / 7);
  return BOSSES[((weeks % BOSSES.length) + BOSSES.length) % BOSSES.length];
}

/** Keadaan sebuah hari seperti yang ditunjukkan BASE di hari itu: aturannya sama dengan rekap. */
function dayReader(transactions: BossTransaction[], payday: number | null) {
  const sorted = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
  const dates = sorted.map((tx) => tx.date.slice(0, 10));
  const firstFrom = (date: string) => {
    let low = 0;
    let high = dates.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (dates[middle] < date) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  return (date: string): DayState => {
    const day = parseDateStr(date);
    const start = firstFrom(date);
    const end = firstFrom(toDateStr(addDays(day, 1)));
    if (start === end) return "empty";
    const known = sorted.slice(firstFrom(toDateStr(addDays(day, -INCOME_WINDOW_DAYS))), end);
    const { income, broken } = dailyAllowance(known, payday, day);
    // Tanpa pemasukan tidak ada jatah untuk diukur: bukan aman, tapi bukan jebol juga
    if (income === 0) return "empty";
    return broken ? "broken" : "safe";
  };
}

function readWeek(read: (date: string) => DayState, monday: string, now: Date): BossWeek {
  const today = toDateStr(now);
  const days = Array.from({ length: 7 }, (_, i): BossDay => {
    const date = toDateStr(addDays(parseDateStr(monday), i));
    // Hari ini baru dihitung aman setelah lewat, tapi kalau sudah jebol langsung ketahuan
    const state = date < today ? read(date) : date === today && read(date) === "broken" ? "broken" : "pending";
    return { date, state, today: date === today };
  });
  const count = (state: BossDay["state"]) => days.filter((d) => d.state === state).length;
  const hits = count("safe");
  const end = days[6].date;
  return {
    boss: bossOf(monday),
    start: monday,
    end,
    days,
    hits,
    hitsLeft: Math.max(0, HITS_TO_WIN - hits),
    status: hits >= HITS_TO_WIN ? "won" : end < today ? "escaped" : "fighting",
    winnable: hits + count("pending") >= HITS_TO_WIN,
  };
}

export function bossWeek(transactions: BossTransaction[], payday: number | null, monday: string, now: Date = localNow()): BossWeek {
  return readWeek(dayReader(transactions, payday), monday, now);
}

/**
 * Minggu-minggu yang sudah ada hasilnya, terbaru dulu. Minggu tanpa catatan dilewati, dan minggu pertama hanya
 * dihitung kalau catatannya mulai paling lambat hari Rabu (masih sempat lima hari).
 */
export function bossHistory(transactions: BossTransaction[], payday: number | null, now: Date = localNow()): BossWeek[] {
  const recorded = transactions.map((tx) => tx.date.slice(0, 10)).filter((date) => date <= toDateStr(now));
  if (recorded.length === 0) return [];
  const first = recorded.reduce((a, b) => (b < a ? b : a));
  const read = dayReader(transactions, payday);

  const weeks: BossWeek[] = [];
  const start = mondayOf(addDays(parseDateStr(first), HITS_TO_WIN - 1));
  for (let monday = mondayOf(now); monday >= start; monday = toDateStr(addDays(parseDateStr(monday), -7))) {
    const week = readWeek(read, monday, now);
    if (week.status !== "fighting" && week.days.some((d) => d.state === "safe" || d.state === "broken")) weeks.push(week);
  }
  return weeks;
}

/** Kemenangan minggu ini atau minggu lalu yang belum diumumkan. `seen` = Senin kemenangan terakhir yang sudah. */
export function newBossWin(transactions: BossTransaction[], payday: number | null, seen: string | null, now: Date = localNow()): BossWeek | null {
  const read = dayReader(transactions, payday);
  const weeks = [now, addDays(now, -7)].map((date) => readWeek(read, mondayOf(date), now));
  return weeks.find((week) => week.status === "won" && week.start > (seen ?? "")) ?? null;
}

export function readBossSeen(metadata: Record<string, unknown> | null | undefined): string | null {
  const raw = metadata?.boss_seen;
  return isDateStr(raw) ? raw : null;
}
