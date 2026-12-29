import type { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Transaction } from "@/types/domain";

/** Batas baris per permintaan di Supabase. */
const PAGE = 1000;

/** Semua catatan milik user dari yang terlama, hanya kolom yang diminta. null = gagal dibaca. */
async function readAll<T>(supabase: ReturnType<typeof createServerSupabaseClient>, userId: string, columns: string): Promise<T[] | null> {
  const page = (from: number) =>
    supabase
      .from("transactions")
      .select(columns, { count: "exact" })
      .eq("user_id", userId)
      .order("date")
      .order("id")
      .range(from, from + PAGE - 1);

  const first = await page(0);
  if (first.error) return null;
  const total = first.count ?? first.data.length;
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(total / PAGE) - 1) }, (_, i) => page((i + 1) * PAGE)));
  if (rest.some((r) => r.error)) return null;
  return [first, ...rest].flatMap((r) => (r.data ?? []) as T[]);
}

/** Tanggal semua catatan, untuk menghitung XP Koin Quest. */
export async function getRecordDates(supabase: ReturnType<typeof createServerSupabaseClient>, userId: string): Promise<string[] | null> {
  const rows = await readAll<Pick<Transaction, "date">>(supabase, userId, "date");
  return rows && rows.map((row) => String(row.date));
}

/** Semua catatan secukupnya untuk memutar ulang jatah harian (bos mingguan dan pialanya). */
export function getRecords(supabase: ReturnType<typeof createServerSupabaseClient>, userId: string) {
  return readAll<Pick<Transaction, "type" | "amount" | "date" | "note">>(supabase, userId, "type, amount, date, note");
}
