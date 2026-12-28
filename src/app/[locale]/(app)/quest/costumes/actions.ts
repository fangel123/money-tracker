"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isCostumeId, type CostumeId } from "@/lib/costumes";

const costumeUpdateSchema = z.object({
  costume: z.custom<CostumeId>(isCostumeId).optional(),
  /** Level yang kostumnya sudah diumumkan ke pengguna. */
  seenLevel: z.number().int().min(1).max(10_000).optional(),
});

/** Simpan kostum yang dipakai dan/atau level yang sudah diumumkan ke auth user_metadata. */
export async function saveCostume(update: z.infer<typeof costumeUpdateSchema>) {
  const parsed = costumeUpdateSchema.safeParse(update);
  if (!parsed.success) return { success: false };

  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const { costume, seenLevel } = parsed.data;
  const { error } = await supabase.auth.updateUser({
    data: { ...(costume && { costume }), ...(seenLevel && { costume_level: seenLevel }) },
  });
  return { success: !error };
}
