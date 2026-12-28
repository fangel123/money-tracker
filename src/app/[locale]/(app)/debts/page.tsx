import { createServerSupabaseClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { DebtsContent } from "./DebtsContent";

interface DebtsPageProps {
  params: { locale: string };
  /** split=1: baru saja mencatat patungan. */
  searchParams: { split?: string };
}

export default async function DebtsPage({ params: { locale }, searchParams }: DebtsPageProps) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/login`);
  }

  // Coba ambil data debts, tangkap error jika tabel belum ada
  const [{ data: debts, error }, { data: accounts }, { data: categories }] = await Promise.all([
    supabase.from("debts").select("*").order("created_at", { ascending: false }).order("name"),
    supabase.from("accounts").select("*").eq("user_id", user.id).eq("is_active", true),
    supabase.from("categories").select("*").eq("user_id", user.id).eq("is_active", true),
  ]);

  return (
    <DebtsContent 
      user={user} 
      initialDebts={debts || []} 
      dbReady={!error} 
      accounts={accounts || []}
      categories={categories || []}
      justSplit={searchParams.split === "1"}
    />
  );
}
