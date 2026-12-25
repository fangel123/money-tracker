import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { readReminderPrefs } from "@/lib/reminders";
import { readPayday, toDateStr } from "@/lib/payday";
import { readFavorites } from "@/lib/quick-add";
import { questXp } from "@/lib/quest";
import { getBudgetsWithSpent } from "@/lib/queries/budgets";
import { getRecordDates } from "@/lib/queries/record-dates";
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

  // Rentang bulan berjalan, supaya ringkasan Dashboard menghitung SEMUA transaksi
  // bulan ini (bukan cuma 5 baris terakhir seperti sebelumnya)
  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthEnd = `${nextMonth.getFullYear()}-${String(nextMonth.getMonth() + 1).padStart(2, "0")}-01`;
  // Siklus gajian bisa mulai di bulan lalu; ambil ~70 hari supaya gaji siklus ini & sebelumnya ikut terbaca
  const fetchStart = toDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 70));

  // Fetch dashboard data
  const [
    { data: transactions },
    { data: accounts },
    budgets,
    { data: categories },
    { data: debts },
    { data: profile },
    recordDates,
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .gte("date", fetchStart)
      .lt("date", monthEnd)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("accounts").select("*").eq("user_id", user.id).eq("is_active", true),
    getBudgetsWithSpent(supabase, user.id, now),
    supabase.from("categories").select("*").eq("user_id", user.id).eq("is_active", true),
    supabase.from("debts").select("*").eq("user_id", user.id).eq("status", "active"),
    supabase.from("profiles").select("full_name").eq("id", user.id).single(),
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

  // Banner peringatan ikut pengaturan Pengingat di halaman Pengaturan
  const reminderPrefs = readReminderPrefs(user.user_metadata);

  return (
    <DashboardContent
      locale={locale as "id" | "en"}
      displayName={profile?.full_name || user.user_metadata?.full_name || null}
      transactions={transactions || []}
      accounts={accounts || []}
      categories={categories || []}
      budgetAlerts={reminderPrefs.budget ? budgetAlerts : []}
      debtReminders={reminderPrefs.debt ? debtReminders : []}
      payday={readPayday(user.user_metadata)}
      favorites={readFavorites(user.user_metadata)}
      xp={questXp(recordDates ?? (transactions || []).map((t) => t.date))}
    />
  );
}