import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readHeld } from "@/lib/held";
import { HeldContent } from "./HeldContent";

export default async function HeldPage({ params: { locale } }: { params: { locale: string } }) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  return <HeldContent locale={locale as "id" | "en"} held={readHeld(user.user_metadata)} />;
}
