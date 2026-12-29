import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getRecords } from "@/lib/queries/records";
import { bossHistory } from "@/lib/boss";
import { readPayday } from "@/lib/payday";
import { TrophiesContent } from "./TrophiesContent";

export default async function TrophiesPage({ params: { locale } }: { params: { locale: string } }) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const records = await getRecords(supabase, user.id);
  // Jangan tampilkan rak kosong hanya karena datanya gagal dibaca
  if (!records) throw new Error("Gagal membaca catatan");
  const weeks = bossHistory(records, readPayday(user.user_metadata));
  return <TrophiesContent locale={locale as "id" | "en"} weeks={weeks.map(({ boss, start, end, status }) => ({ boss, start, end, won: status === "won" }))} />;
}
