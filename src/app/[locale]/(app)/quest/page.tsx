import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getBudgetsWithSpent } from "@/lib/queries/budgets";
import { getRecords } from "@/lib/queries/records";
import { bossHistory, bossWeek, mondayOf } from "@/lib/boss";
import { INCOME_WINDOW_DAYS, addDays, localNow, readPayday, toDateStr } from "@/lib/payday";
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
  const [records, budgets, { data: goals }] = await Promise.all([
    getRecords(supabase, user.id),
    getBudgetsWithSpent(supabase, user.id, now),
    supabase.from("goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);
  // Jangan tampilkan level 1 dan bos segar hanya karena datanya gagal dibaca
  if (!records) throw new Error("Gagal membaca catatan");

  const payday = readPayday(user.user_metadata);
  // Cukup untuk siklus gajian berjalan + yang sebelumnya
  const from = toDateStr(addDays(now, -INCOME_WINDOW_DAYS));

  return (
    <QuestContent
      locale={locale as "id" | "en"}
      transactions={records.filter((r) => r.date >= from)}
      goals={(goals || []) as Goal[]}
      payday={payday}
      budgetCount={budgets.length}
      brokenBudgets={budgets.filter((b) => b.spent > Number(b.amount)).length}
      xp={questXp(records.map((r) => r.date))}
      boss={bossWeek(records, payday, mondayOf(now), now)}
      trophies={bossHistory(records, payday, now).filter((w) => w.status === "won").length}
    />
  );
}
