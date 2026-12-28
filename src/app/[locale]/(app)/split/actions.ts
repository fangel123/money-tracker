"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { splitName, splitRecords } from "@/lib/split";
import { splitSchema, type SplitFormData } from "@/lib/validators/split";

/** Catat patungan: bagianku + talangan teman sebagai pengeluaran, dan satu piutang untuk tiap teman. */
export async function createSplit(data: SplitFormData) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const parsed = splitSchema.safeParse(data);
  if (!parsed.success) return { error: parsed.error.errors[0].message, success: false };
  const { event, total, account_id, category_id, date, shares } = parsed.data;

  // ID dibuat di sini supaya pengeluarannya bisa dibatalkan kalau piutangnya gagal dicatat
  const records = splitRecords(event, total, shares.map((s) => s.amount)).map((r) => ({ ...r, id: randomUUID() }));
  const { error } = await supabase
    .from("transactions")
    .insert(records.map((r) => ({ ...r, user_id: user.id, type: "expense", account_id, category_id, date, is_recurring: false })));
  if (error) return { error: error.message, success: false };

  const { error: debtError } = await supabase.from("debts").insert(
    shares.map((s) => ({
      user_id: user.id,
      name: splitName(s.name, event),
      type: "receivable",
      amount: s.amount,
      remaining_amount: s.amount,
    }))
  );
  if (debtError) {
    const { error: undoError } = await supabase.from("transactions").delete().in("id", records.map((r) => r.id)).eq("user_id", user.id);
    return {
      error: undoError
        ? `Pengeluaran "${event}" sudah tercatat, tapi piutangnya gagal. Hapus catatannya di Log lalu coba lagi.`
        : "Gagal mencatat piutang. Tidak ada yang tersimpan, coba lagi.",
      success: false,
    };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/budgets");
  revalidatePath("/debts");
  return { success: true };
}
