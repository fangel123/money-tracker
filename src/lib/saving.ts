/** Setoran ke misi tabungan dicatat sebagai pengeluaran dengan catatan "(Tabungan) <nama misi>". */
export const SAVING_PREFIX = "(Tabungan) ";

/** Uangnya keluar dari dompet, tapi bukan jajan: tidak memotong HP hari itu dan tidak masuk hitungan boros. */
export function isSaving(tx: { type: string; note?: string | null }) {
  return tx.type === "expense" && !!tx.note?.startsWith(SAVING_PREFIX);
}
