import { toDateStr } from "./payday";

/**
 * Koin Quest: level, XP, dan streak dihitung dari transaksi yang sudah ada — tidak ada data baru
 * yang disimpan. Tiap catatan = 10 XP, jadi level hanya bisa naik.
 */
export const XP_PER_TRANSACTION = 10;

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

/**
 * Hari berturut-turut yang punya minimal satu catatan, dihitung mundur dari hari ini.
 * Kalau hari ini belum ada catatan, streak masih dihitung dari kemarin (belum putus sampai lewat tengah malam).
 */
export function recordStreak(transactionDates: string[], today: Date = new Date()) {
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
