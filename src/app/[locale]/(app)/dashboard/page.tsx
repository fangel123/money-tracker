import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { readReminderPrefs } from "@/lib/reminders";
import { newBossWin, readBossSeen } from "@/lib/boss";
import { readHeld, sortHeld } from "@/lib/held";
import { readLeftoverSeen, yesterdayLeftover } from "@/lib/leftover";
import { localNow, readPayday } from "@/lib/payday";
import { readFavorites } from "@/lib/quick-add";
import { readSeenLevel } from "@/lib/costumes";
import { questXp } from "@/lib/quest";
import { finishedCycles, isRecapReady, readRecapSeen } from "@/lib/recap";
import { getBudgetsWithSpent } from "@/lib/queries/budgets";
import { getRecentData } from "@/lib/queries/recent";
import { getRecordDates } from "@/lib/queries/records";
import type { Goal } from "@/types/domain";
import { DashboardContent } from "./DashboardContent";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = createServerSupabaseClient();
  
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login`);
  }

  const now = localNow();

  // Fetch dashboard data
  const [{ transactions, accounts, categories }, budgets, { data: debts }, { data: profile }, { data: goals }, recordDates] = await Promise.all([
    getRecentData(supabase, user.id, now),
    getBudgetsWithSpent(supabase, user.id, now),
    supabase.from("debts").select("*").eq("user_id", user.id).eq("status", "active"),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
    supabase.from("goals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    getRecordDates(supabase, user.id),
  ]);

  // Budget yang sudah melewati batas peringatannya masing-masing (disimpan sebagai pecahan: 0.8 = 80%)
  const budgetAlerts = budgets.filter((b) => {
    const threshold = Number(b.alert_threshold ?? 0.8);
    return b.percent >= (threshold <= 1 ? threshold * 100 : threshold);
  });

  // Utang/piutang yang jatuh tempo dalam 7 hari ke depan (atau sudah lewat)
  const in7Days = new Date(now);
  in7Days.setDate(now.getDate() + 7);
  const in7DaysStr = `${in7Days.getFullYear()}-${String(in7Days.getMonth() + 1).padStart(2, "0")}-${String(in7Days.getDate()).padStart(2, "0")}`;
  const debtReminders = (debts || []).filter((d) => d.due_date && d.due_date <= in7DaysStr);

  // Siklus yang baru tamat, selama rekapnya belum dibuka atau ditunda
  const payday = readPayday(user.user_metadata);
  const [finished] = finishedCycles(transactions, payday, now);
  const seen = readRecapSeen(user.user_metadata);
  const recapReady = (!seen || finished.month > seen) && isRecapReady(transactions, finished);

  // Sisa jatah kemarin, selama tawarannya belum dijawab
  const leftover = yesterdayLeftover(transactions, payday, now);

  // Banner peringatan ikut pengaturan Pengingat di halaman Pengaturan
  const reminderPrefs = readReminderPrefs(user.user_metadata);

  return (
    <DashboardContent
      locale={locale as "id" | "en"}
      displayName={profile?.full_name || user.user_metadata?.full_name || null}
      transactions={transactions}
      accounts={accounts}
      categories={categories}
      budgetAlerts={reminderPrefs.budget ? budgetAlerts : []}
      debtReminders={reminderPrefs.debt ? debtReminders : []}
      payday={payday}
      recap={recapReady ? finished : null}
      dueItems={sortHeld(readHeld(user.user_metadata).items, now).due}
      leftover={leftover && leftover.day !== readLeftoverSeen(user.user_metadata) ? leftover : null}
      goals={((goals || []) as Goal[]).filter((g) => Number(g.current_amount) < Number(g.target_amount))}
      bossWin={newBossWin(transactions, payday, readBossSeen(user.user_metadata), now)}
      favorites={readFavorites(user.user_metadata)}
      seenLevel={readSeenLevel(user.user_metadata)}
      xp={questXp(recordDates ?? transactions.map((t) => t.date))}
    />
  );
}
