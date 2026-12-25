import type { Budget } from "@/types/domain";

/** Batas yang masih bisa dipinjam dari sebuah budget (batasnya sendiri tidak boleh jadi nol). */
const spare = (b: Budget) => Number(b.amount) - Math.max(1, Number(b.spent || 0));

export interface RepairPlan {
  /** Budget yang batasnya dikurangi, yang sisanya paling banyak dulu. */
  donors: Budget[];
  /** Semua baris yang berubah (budget yang pecah + para donor) dengan jumlah barunya. */
  rows: Budget[];
}

/**
 * Tutup kekurangan budget yang jebol dengan sisa budget lain di periode yang sama. Total budget tidak
 * berubah: yang satu naik, yang lain turun. null = sisa semua budget lain tidak cukup.
 */
export function planRepair(broken: Budget, budgets: Budget[]): RepairPlan | null {
  const deficit = Number(broken.spent || 0) - Number(broken.amount);
  if (deficit <= 0) return null;

  let need = deficit;
  const donors: Budget[] = [];
  const rows: Budget[] = [{ ...broken, amount: Number(broken.amount) + deficit }];
  const candidates = budgets.filter((b) => b.id !== broken.id && b.period === broken.period && spare(b) > 0).sort((a, b) => spare(b) - spare(a));
  for (const donor of candidates) {
    if (need <= 0) break;
    const take = Math.min(need, spare(donor));
    donors.push(donor);
    rows.push({ ...donor, amount: Number(donor.amount) - take });
    need -= take;
  }
  return need > 0 ? null : { donors, rows };
}
