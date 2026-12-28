/**
 * Patungan: aku bayar dulu semuanya, bagian teman jadi piutang.
 * Tabel debts tidak punya kolom acara, jadi acaranya ikut di nama: "Budi · Makan malam".
 */
const SEPARATOR = " · ";
/** Sama dengan batas nama di debtSchema. */
export const MAX_DEBT_NAME = 50;
export const MAX_PERSON_NAME = 20;
export const MAX_FRIENDS = 20;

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
