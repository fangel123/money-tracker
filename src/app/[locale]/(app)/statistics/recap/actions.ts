"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { localNow, toDateStr } from "@/lib/payday";
import { isRecapMonth } from "@/lib/recap";

const monthSchema = z.custom<string>(isRecapMonth);

/** Rekap sudah dibuka atau ditunda: kartunya tidak muncul lagi di BASE. */
export async function saveRecapSeen(month: string) {
  const parsed = monthSchema.safeParse(month);
  if (!parsed.success) return { success: false };

  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const { error } = await supabase.auth.updateUser({ data: { recap_seen: parsed.data } });
  return { success: !error };
}

const shieldSchema = z.object({
  categoryId: z.string().uuid(),
  amount: z.number().int().positive(),
});

/**
 * Pasang perisai bulanan yang disarankan rekap, atau kecilkan yang sudah ada. Mulainya hari ini, supaya belanja
 * sebelum gajian tidak langsung memecahkannya. Perisai yang sudah lebih ketat dibiarkan.
 */
export async function installShield(input: z.infer<typeof shieldSchema>) {
  const parsed = shieldSchema.safeParse(input);
  if (!parsed.success) return { success: false };
  const { categoryId, amount } = parsed.data;

  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const [category, budgets] = await Promise.all([
    supabase.from("categories").select("id").eq("id", categoryId).eq("user_id", user.id).maybeSingle(),
    supabase
      .from("budgets")
      .select("id, amount")
      .eq("user_id", user.id)
      .eq("category_id", categoryId)
      .eq("period", "monthly")
      .order("amount", { ascending: true })
      .limit(1),
  ]);
  if (!category.data || budgets.error) return { success: false };

  const current = budgets.data[0];
  if (current && Number(current.amount) <= amount) return { success: true };

  const shield = { amount, start_date: toDateStr(localNow()) };
  const { error } = current
    ? await supabase.from("budgets").update(shield).eq("id", current.id).eq("user_id", user.id)
    : await supabase.from("budgets").insert({ ...shield, user_id: user.id, category_id: categoryId, period: "monthly", alert_threshold: 0.8 });
  return { success: !error };
}
