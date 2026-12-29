import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getBudgetsWithSpent } from "@/lib/queries/budgets";
import { getRecentData } from "@/lib/queries/recent";
import { readHeld } from "@/lib/held";
import { localNow, readPayday } from "@/lib/payday";
import { CheckContent } from "./CheckContent";

interface CheckPageProps {
  params: { locale: string };
  /** Dari catat cepat di Dashboard: teks yang diketik + kategori & dompet yang dipilih. Dari daftar tahan: id barangnya. */
  searchParams: { q?: string | string[]; category?: string | string[]; wallet?: string | string[]; held?: string | string[] };
}

const single = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function CheckPage({ params: { locale }, searchParams }: CheckPageProps) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const now = localNow();
  const [{ transactions, accounts, categories }, budgets] = await Promise.all([
    getRecentData(supabase, user.id, now),
    getBudgetsWithSpent(supabase, user.id, now),
  ]);

  return (
    <CheckContent
      locale={locale as "id" | "en"}
      transactions={transactions}
      accounts={accounts}
      categories={categories}
      budgets={budgets}
      payday={readPayday(user.user_metadata)}
      heldItem={readHeld(user.user_metadata).items.find((i) => i.id === single(searchParams.held)) ?? null}
      initialText={single(searchParams.q).slice(0, 200)}
      initialCategoryId={single(searchParams.category)}
      initialAccountId={single(searchParams.wallet)}
    />
  );
}
