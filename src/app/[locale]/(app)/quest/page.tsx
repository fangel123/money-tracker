import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getBudgetsWithSpent } from "@/lib/queries/budgets";
import { getRecordDates } from "@/lib/queries/record-dates";
import { localNow, readPayday, toDateStr } from "@/lib/payday";
import { questXp } from "@/lib/quest";
import type { Goal } from "@/types/domain";
import { QuestContent } from "./QuestContent";

export default async function QuestPage({ params: { locale } }: { params: { locale: string } }) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const now = localNow();
  // Cukup untuk siklus gajian berjalan + yang sebelumnya
  const fetchStart = toDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 70));

  const [{ data: transactions }, budgets, { data: goals }, recordDates] = await Promise.all([
    supabase.from("transactions").select("type, amount, date, note").eq("user_id", user.id).gte("date", fetchStart).order("date", { ascending: false }),
    getBudgetsWithSpent(supabase, user.id, now),
    supabase.from("goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    getRecordDates(supabase, user.id),
  ]);

  return (
    <QuestContent
      locale={locale as "id" | "en"}
      transactions={transactions || []}
      goals={(goals || []) as Goal[]}
      payday={readPayday(user.user_metadata)}
      budgetCount={budgets.length}
      brokenBudgets={budgets.filter((b) => b.spent > Number(b.amount)).length}
      xp={questXp(recordDates ?? (transactions || []).map((t) => t.date))}
    />
  );
}
