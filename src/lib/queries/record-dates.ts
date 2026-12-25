import type { createServerSupabaseClient } from "@/lib/supabase/server";

/** Batas baris per permintaan di Supabase. */
const PAGE = 1000;

/**
 * Tanggal semua catatan milik user (hanya kolom tanggal), untuk menghitung XP Koin Quest.
 * null = gagal dibaca.
 */
export async function getRecordDates(supabase: ReturnType<typeof createServerSupabaseClient>, userId: string): Promise<string[] | null> {
  const page = (from: number) =>
    supabase
      .from("transactions")
      .select("date", { count: "exact" })
      .eq("user_id", userId)
      .order("date")
      .order("id")
      .range(from, from + PAGE - 1);

  const first = await page(0);
  if (first.error) return null;
  const total = first.count ?? first.data.length;
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(total / PAGE) - 1) }, (_, i) => page((i + 1) * PAGE)));
  if (rest.some((r) => r.error)) return null;
  return [first, ...rest].flatMap((r) => (r.data ?? []).map((row) => String(row.date)));
}
