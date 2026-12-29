import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { localNow, readPayday } from "@/lib/payday";
import { finishedCycles, isRecapReady } from "@/lib/recap";
import { StatisticsContent, type StatTransaction } from "./StatisticsContent";

/** Rekap bulanan yang ditawarkan: paling banyak 6, dicari setahun ke belakang. */
const RECAP_CYCLES = 12;
const MAX_RECAPS = 6;

export default async function StatisticsPage({ params: { locale } }: { params: { locale: string } }) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login`);
  }

  // Mulai 1 Januari tahun lalu: cukup untuk periode "Tahun" + perbandingan dengan tahun lalu
  const startDate = `${localNow().getFullYear() - 1}-01-01`;

  // Terbaru dulu: Supabase mengirim paling banyak 1000 baris, jadi yang terpotong harus yang lama
  const { data } = await supabase
    .from("transactions")
    .select("id, type, amount, date, note, category_id, category:categories(name, color, icon)")
    .eq("user_id", user.id)
    .gte("date", startDate)
    .order("date", { ascending: false });

  const transactions = (data || []) as unknown as StatTransaction[];
  const payday = readPayday(user.user_metadata);
  const recaps = finishedCycles(transactions, payday, localNow(), RECAP_CYCLES)
    .filter((cycle) => isRecapReady(transactions, cycle))
    .slice(0, MAX_RECAPS);

  return <StatisticsContent locale={locale as "id" | "en"} transactions={transactions} payday={payday} recaps={recaps} />;
}
