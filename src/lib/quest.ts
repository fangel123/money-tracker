import { localNow, toDateStr } from "./payday";

/**
 * Koin Quest: level, XP, dan streak dihitung dari transaksi yang sudah ada — tidak ada data baru
 * yang disimpan. Menghapus transaksi berarti XP-nya ikut hilang, jadi level bisa turun.
 */
export const XP_PER_TRANSACTION = 10;
/** Bonus tiap kali streak genap 7 hari (quest harian). */
export const XP_PER_STREAK = 50;
export const STREAK_DAYS = 7;

/** XP yang dibutuhkan dari level `level` ke level berikutnya: 100, 120, 140, ... */
export function xpToNextLevel(level: number) {
  return 100 + 20 * (level - 1);
}

export function levelFromXp(xp: number) {
  let level = 1;
  let rest = Math.max(0, Math.floor(xp));
  while (rest >= xpToNextLevel(level)) {
    rest -= xpToNextLevel(level);
    level++;
  }
  return { level, xpInLevel: rest, xpForNext: xpToNextLevel(level) };
}

/** Total XP dari tanggal semua catatan: 10 per catatan + 50 per 7 hari berturut-turut. */
export function questXp(dates: string[]) {
  const days = [...new Set(dates.map((d) => d.slice(0, 10)))].sort();
  let run = 0;
  let previous = 0;
  let streaks = 0;
  for (const day of days) {
    const time = Date.parse(day);
    run = time - previous === 86_400_000 ? run + 1 : 1;
    previous = time;
    if (run % STREAK_DAYS === 0) streaks++;
  }
  return dates.length * XP_PER_TRANSACTION + streaks * XP_PER_STREAK;
}

/**
 * Hari berturut-turut yang punya minimal satu catatan, dihitung mundur dari hari ini.
 * Kalau hari ini belum ada catatan, streak masih dihitung dari kemarin (belum putus sampai lewat tengah malam).
 */
export function recordStreak(transactionDates: string[], today: Date = localNow()) {
  const days = new Set(transactionDates.map((d) => d.slice(0, 10)));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(toDateStr(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(toDateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Kotak terisi di quest 7 hari: 0–7, mulai lagi dari 1 setelah genap seminggu. */
export function streakCells(streak: number) {
  return streak === 0 ? 0 : ((streak - 1) % STREAK_DAYS) + 1;
}
