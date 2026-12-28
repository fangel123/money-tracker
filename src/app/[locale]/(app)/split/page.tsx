import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getRecentData } from "@/lib/queries/recent";
import { SplitContent } from "./SplitContent";

export default async function SplitPage({ params: { locale } }: { params: { locale: string } }) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const { transactions, accounts, categories } = await getRecentData(supabase, user.id);
  return <SplitContent locale={locale as "id" | "en"} transactions={transactions} accounts={accounts} categories={categories} />;
}
