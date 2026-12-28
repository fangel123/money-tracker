import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getRecordDates } from "@/lib/queries/record-dates";
import { questXp } from "@/lib/quest";
import { CostumesContent } from "./CostumesContent";

export default async function CostumesPage({ params: { locale } }: { params: { locale: string } }) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const recordDates = await getRecordDates(supabase, user.id);
  // Jangan tampilkan semua kostum terkunci hanya karena datanya gagal dibaca
  if (!recordDates) throw new Error("Gagal membaca catatan");
  return <CostumesContent xp={questXp(recordDates)} />;
}
