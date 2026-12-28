/**
 * Patungan: aku bayar dulu semuanya, bagian teman jadi piutang.
 * Tabel debts tidak punya kolom acara, jadi acaranya ikut di nama: "Budi · Makan malam".
 */
const SEPARATOR = " · ";
/** Sama dengan batas nama di debtSchema. */
export const MAX_DEBT_NAME = 50;
export const MAX_PERSON_NAME = 20;
export const MAX_FRIENDS = 20;

/** Awalan catatan uang yang cuma lewat: talangan untuk teman, dan pelunasan piutang lewat TERIMA. */
export const ADVANCE_PREFIX = "(Talangan) ";
export const RECEIVABLE_PREFIX = "(Piutang) ";

/** Bukan jajan dan bukan pemasukanku, jadi tidak ikut dihitung di jatah harian. Saldo dompet tetap berubah. */
export function isPassThrough(tx: { type: string; note?: string | null }) {
  return (tx.type === "expense" && !!tx.note?.startsWith(ADVANCE_PREFIX)) || (tx.type === "income" && !!tx.note?.startsWith(RECEIVABLE_PREFIX));
}

/** Pengeluaran yang dicatat untuk satu patungan: bagianku dan talangan teman, dipisah. Yang nol dilewati. */
export function splitRecords(event: string, total: number, shares: number[]) {
  const advance = shares.reduce((sum, s) => sum + s, 0);
  return [
    { note: event, amount: total - advance },
    { note: `${ADVANCE_PREFIX}${event}`, amount: advance },
  ].filter((r) => r.amount > 0);
}

/** Bagi rata; sisa pembulatan ditanggung yang membayar. */
export function splitEqually(total: number, friends: number) {
  const each = friends > 0 ? Math.floor(total / (friends + 1)) : 0;
  return { mine: total - each * friends, each };
}

export function splitName(person: string, event: string) {
  const name = person.replace(/\s*·\s*/g, " ").trim().slice(0, MAX_PERSON_NAME);
  return `${name}${SEPARATOR}${event.trim()}`.slice(0, MAX_DEBT_NAME).trim();
}

/** Kebalikan splitName; null kalau ini utang/piutang biasa. */
export function readSplitName(name: string): { person: string; event: string } | null {
  const at = name.indexOf(SEPARATOR);
  if (at <= 0) return null;
  return { person: name.slice(0, at), event: name.slice(at + SEPARATOR.length) };
}
