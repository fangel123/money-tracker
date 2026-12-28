import type { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Budget } from "@/types/domain";
import { budgetSpent, expensesFrom } from "@/lib/budget-spent";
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
      .select("category_id, amount, date, note")
      .eq("user_id", userId)
      .eq("type", "expense")
      .gte("date", expensesFrom(now)),
  ]);

  return ((budgets || []) as Budget[]).map((b) => {
    const spent = budgetSpent(b, expenses || [], now);
    return { ...b, spent, percent: Number(b.amount) > 0 ? Math.round((spent / Number(b.amount)) * 100) : 0 };
  });
}
