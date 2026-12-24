import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Dipanggil Vercel Cron + GitHub Actions supaya database Supabase (paket gratis)
// tidak dijeda karena "tidak aktif 7 hari". Publik & aman: pakai anon key, jadi
// RLS tetap berlaku dan kueri ini tidak mengembalikan data siapa pun.
export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await supabase.from("categories").select("id").limit(1);
  const body = { ok: !error, ms: Date.now() - started };
  return NextResponse.json(error ? { ...body, error: error.message } : body, {
    status: error ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
