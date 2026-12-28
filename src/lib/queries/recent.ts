import type { createServerSupabaseClient } from "@/lib/supabase/server";
import { localNow, toDateStr } from "@/lib/payday";
import type { Account, Category, Transaction } from "@/types/domain";

/**
 * Data untuk jatah harian & catat cepat: transaksi ~70 hari terakhir sampai akhir bulan ini, plus dompet
 * dan kategori aktif. Dipakai Dashboard, Cek Dulu, dan Patungan supaya angkanya selalu sama.
 */
export async function getRecentData(supabase: ReturnType<typeof createServerSupabaseClient>, userId: string, now: Date = localNow()) {
  // Siklus gajian bisa mulai di bulan lalu; ~70 hari supaya gaji siklus ini & sebelumnya ikut terbaca
  const from = toDateStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 70));
  const until = toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 1));

  const [{ data: transactions }, { data: accounts }, { data: categories }] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .gte("date", from)
      .lt("date", until)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("accounts").select("*").eq("user_id", userId).eq("is_active", true),
    supabase.from("categories").select("*").eq("user_id", userId).eq("is_active", true),
  ]);

  return {
    transactions: (transactions || []) as Transaction[],
    accounts: (accounts || []) as Account[],
    categories: (categories || []) as Category[],
  };
}
