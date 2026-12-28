import type { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Budget } from "@/types/domain";
import { getPeriodRange } from "@/lib/utils";
import { localNow } from "@/lib/payday";

export type BudgetWithSpent = Budget & { spent: number; percent: number };

/** Budget + yang sudah terpakai di periode berjalannya (dihitung dari transaksi; tidak disimpan di database). */
export async function getBudgetsWithSpent(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  userId: string,
  now: Date = localNow()
): Promise<BudgetWithSpent[]> {
  const [{ data: budgets }, { data: expenses }] = await Promise.all([
    supabase.from("budgets").select("*, category:categories(*)").eq("user_id", userId),
    supabase
      .from("transactions")
      .select("category_id, amount, date")
      .eq("user_id", userId)
      .eq("type", "expense")
      .gte("date", `${now.getFullYear()}-01-01`),
  ]);

  return ((budgets || []) as Budget[]).map((b) => {
    const { start, end } = getPeriodRange(b.period, now);
    const spent = (expenses || [])
      .filter((t) => t.category_id === b.category_id && t.date >= start && t.date < end)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return { ...b, spent, percent: Number(b.amount) > 0 ? Math.round((spent / Number(b.amount)) * 100) : 0 };
  });
}
