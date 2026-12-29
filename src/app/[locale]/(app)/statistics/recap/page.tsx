import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { localNow, readPayday, toDateStr } from "@/lib/payday";
import { buildRecap, compareRecaps, finishedCycles, isRecapReady, readRecapSeen, recapStars, suggestShield, type RecapTransaction } from "@/lib/recap";
import type { Transaction } from "@/types/domain";
import { RecapContent } from "./RecapContent";

interface RecapPageProps {
  params: { locale: string };
  /** "2026-12"; kosong = rekap terbaru. */
  searchParams: { month?: string | string[] };
}

/** Rekap yang bisa dibuka: satu tahun ke belakang, ditambah satu bulan sebelumnya sebagai lawan. */
const CYCLES = 13;

export default async function RecapPage({ params: { locale }, searchParams }: RecapPageProps) {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/${locale}/login`);

  const now = localNow();
  const payday = readPayday(user.user_metadata);

  // Batas siklus ditentukan oleh gaji yang masuk, jadi pemasukan dibaca dulu
  const { data: incomes } = await supabase
    .from("transactions")
    .select("type, amount, date, note")
    .eq("user_id", user.id)
    .eq("type", "income")
    .gte("date", toDateStr(new Date(now.getFullYear(), now.getMonth() - CYCLES - 3, 1)))
    .order("date", { ascending: false });

  const cycles = finishedCycles((incomes || []) as Pick<Transaction, "type" | "amount" | "date" | "note">[], payday, now, CYCLES);
  const index = searchParams.month ? cycles.findIndex((c) => c.month === searchParams.month) : 0;
  const cycle = cycles[index];
  const before = cycles[index + 1];
  if (!cycle || !before) redirect(`/${locale}/statistics`);

  const { data } = await supabase
    .from("transactions")
    .select("type, amount, date, note, category_id, category:categories(name)")
    .eq("user_id", user.id)
    .gte("date", before.start)
    .lt("date", cycle.end);
  const transactions = (data || []) as unknown as RecapTransaction[];
  if (!isRecapReady(transactions, cycle)) redirect(`/${locale}/statistics`);

  const recap = buildRecap(transactions, cycle);
  const previous = isRecapReady(transactions, before) ? buildRecap(transactions, before) : null;
  const shield = suggestShield(recap, previous);

  // Perisai bulanan yang sudah ada untuk kategori itu (yang paling ketat)
  const { data: budgets } = shield
    ? await supabase
        .from("budgets")
        .select("amount")
        .eq("user_id", user.id)
        .eq("category_id", shield.categoryId)
        .eq("period", "monthly")
        .order("amount", { ascending: true })
        .limit(1)
    : { data: null };

  const seen = readRecapSeen(user.user_metadata);
  return (
    <RecapContent
      key={recap.month}
      locale={locale as "id" | "en"}
      recap={recap}
      stars={recapStars(recap)}
      duel={previous && compareRecaps(recap, previous)}
      previousMonth={before.month}
      shield={shield}
      currentShield={budgets?.[0] ? Number(budgets[0].amount) : null}
      isNew={index === 0 && (!seen || cycle.month > seen)}
    />
  );
}
