"use server";

import { randomUUID } from "crypto";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MAX_HELD_NAME, addHeld, readHeld, settleHeld, type HeldList } from "@/lib/held";
import { localNow, toDateStr } from "@/lib/payday";

const holdSchema = z.object({
  name: z.string().trim().min(1).transform((name) => name.slice(0, MAX_HELD_NAME).trim()),
  amount: z.number().positive().max(999_999_999_999).transform(Math.round),
  /** Barang di daftar yang ditahan ulang. */
  replaceId: z.string().max(40).optional(),
});

/** Baca daftar tahan yang terbaru, ubah, lalu simpan lagi ke auth user_metadata. */
async function updateHeld(change: (list: HeldList) => HeldList | null): Promise<{ success: boolean; full?: boolean }> {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const held = change(readHeld(user.user_metadata));
  if (!held) return { success: false, full: true };
  const { error } = await supabase.auth.updateUser({ data: { held } });
  return { success: !error };
}

/** TAHAN DULU di Cek Dulu: ditanyakan lagi setelah tiga hari. */
export async function holdItem(input: z.input<typeof holdSchema>) {
  const parsed = holdSchema.safeParse(input);
  if (!parsed.success) return { success: false };
  const { name, amount, replaceId } = parsed.data;
  const item = { id: randomUUID().slice(0, 8), name, amount, since: toDateStr(localNow()) };
  return updateHeld((list) => addHeld(list, item, replaceId));
}

const settleSchema = z.object({ id: z.string().min(1).max(40), outcome: z.enum(["forgotten", "bought", "removed"]) });

export async function settleHeldItem(id: string, outcome: z.infer<typeof settleSchema>["outcome"]) {
  const parsed = settleSchema.safeParse({ id, outcome });
  if (!parsed.success) return { success: false };
  return updateHeld((list) => settleHeld(list, parsed.data.id, parsed.data.outcome));
}
