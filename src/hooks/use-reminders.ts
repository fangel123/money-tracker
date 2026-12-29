"use client";

import { useQuery } from "@tanstack/react-query";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { expensesFrom } from "@/lib/budget-spent";
import { computeReminders, readReminderPrefs, type Reminder } from "@/lib/reminders";

/** Pengingat aktif: budget yang hampir/lewat batas dan utang yang jatuh tempo besok atau lewat. */
export function useReminders() {
  return useQuery({
    queryKey: ["reminders"],
    queryFn: async (): Promise<Reminder[]> => {
      const supabase = createBrowserSupabaseClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return [];

      const now = new Date();
      const [{ data: budgets }, { data: expenses }, { data: debts }] = await Promise.all([
        supabase.from("budgets").select("id, category_id, amount, period, start_date, alert_threshold, category:categories(name)").eq("user_id", user.id),
        supabase
          .from("transactions")
          .select("category_id, amount, date, note")
          .eq("user_id", user.id)
          .eq("type", "expense")
          .gte("date", expensesFrom(now)),
        supabase.from("debts").select("id, name, type, remaining_amount, due_date").eq("user_id", user.id).eq("status", "active"),
      ]);

      return computeReminders({
        budgets: (budgets || []) as unknown as Parameters<typeof computeReminders>[0]["budgets"],
        expenses: expenses || [],
        debts: (debts || []) as Parameters<typeof computeReminders>[0]["debts"],
        prefs: readReminderPrefs(user.user_metadata),
        now,
      });
    },
    staleTime: 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
  });
}
