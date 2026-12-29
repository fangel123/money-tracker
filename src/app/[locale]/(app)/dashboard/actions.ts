"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isDateStr, localNow, toDateStr } from "@/lib/payday";
import { readLeftoverSeen } from "@/lib/leftover";
import { readFavorites, type QuickFavorite } from "@/lib/quick-add";
import { SAVING_PREFIX } from "@/lib/saving";

/**
 * Simpan favorit "Catat cepat" ke auth user_metadata.
 * Lewat server action supaya Dashboard tidak perlu memuat supabase-js di browser.
 */
export async function saveFavorites(favorites: QuickFavorite[]) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Unauthorized" };

  // Validasi bentuk data & batasi jumlahnya (readFavorites menyaring item yang tidak valid)
  const clean = readFavorites({ favorites }).map((f) => ({
    id: f.id,
    type: f.type === "income" ? "income" : "expense",
    amount: Math.max(0, Math.round(Number(f.amount))),
    note: String(f.note ?? "").slice(0, 100),
    accountId: f.accountId,
    categoryId: f.categoryId,
  }));

  const { error } = await supabase.auth.updateUser({ data: { favorites: clean } });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

const dateSchema = z.custom<string>(isDateStr);

/** Simpan tanda "sudah dijawab" atau "sudah diumumkan" ke auth user_metadata. */
async function saveMark(key: "leftover_seen" | "boss_seen", date: string) {
  const parsed = dateSchema.safeParse(date);
  if (!parsed.success) return { success: false };
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };
  const { error } = await supabase.auth.updateUser({ data: { [key]: parsed.data } });
  return { success: !error };
}

/** BIARKAN: sisa jatah hari itu tidak ditawarkan lagi. */
export async function skipLeftover(day: string) {
  return saveMark("leftover_seen", day);
}

/** Kemenangan atas bos minggu itu (tanggal Seninnya) sudah diumumkan. */
export async function saveBossSeen(monday: string) {
  return saveMark("boss_seen", monday);
}

const leftoverSchema = z.object({
  day: dateSchema,
  goalId: z.string().uuid(),
  accountId: z.string().uuid(),
  amount: z.number().int().positive().max(999_999_999_999),
});

/**
 * Masukkan sisa jatah kemarin ke misi tabungan: catat setorannya, lalu tambah isi misinya.
 * Tandanya disimpan paling dulu dan dikembalikan kalau gagal, supaya sisa yang sama tidak tersetor dua kali
 * (mis. BASE masih terbuka di HP lain) tapi setoran yang gagal bisa dicoba lagi.
 */
export async function saveLeftover(input: z.infer<typeof leftoverSchema>): Promise<{ success: true; current: number } | { success: false; answered?: boolean }> {
  const parsed = leftoverSchema.safeParse(input);
  if (!parsed.success) return { success: false };
  const { day, goalId, accountId, amount } = parsed.data;

  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const seen = readLeftoverSeen(user.user_metadata);
  if (seen && seen >= day) return { success: false, answered: true };

  const [goal, account, category] = await Promise.all([
    supabase.from("goals").select("name, current_amount").eq("id", goalId).eq("user_id", user.id).maybeSingle(),
    supabase.from("accounts").select("id").eq("id", accountId).eq("user_id", user.id).maybeSingle(),
    supabase.from("categories").select("id").eq("user_id", user.id).eq("type", "expense").eq("is_active", true).ilike("name", "%tabungan%").limit(1).maybeSingle(),
  ]);
  if (!goal.data || !account.data || category.error) return { success: false };

  const { error: markError } = await supabase.auth.updateUser({ data: { leftover_seen: day } });
  if (markError) return { success: false };
  const undo = async (): Promise<{ success: false }> => {
    await supabase.auth.updateUser({ data: { leftover_seen: seen } });
    return { success: false };
  };

  // Setiap pengeluaran wajib berkategori. Kategori "Tabungan" dibuat sekali, supaya setorannya tidak menggerus perisai lain
  let categoryId: string | undefined = category.data?.id;
  if (!categoryId) {
    categoryId = randomUUID();
    const { error } = await supabase
      .from("categories")
      .insert({ id: categoryId, user_id: user.id, name: "Tabungan", type: "expense", icon: "piggy-bank", color: "#5ad1ff" });
    if (error) return undo();
  }

  const id = randomUUID();
  const { error } = await supabase.from("transactions").insert({
    id,
    user_id: user.id,
    type: "expense",
    amount,
    date: toDateStr(localNow()),
    note: `${SAVING_PREFIX}${goal.data.name}`,
    account_id: accountId,
    category_id: categoryId,
    is_recurring: false,
  });
  if (error) return undo();

  const current = Number(goal.data.current_amount) + amount;
  const { error: goalError } = await supabase.from("goals").update({ current_amount: current }).eq("id", goalId).eq("user_id", user.id);
  if (goalError) {
    await supabase.from("transactions").delete().eq("id", id).eq("user_id", user.id);
    return undo();
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/goals");
  return { success: true, current };
}
