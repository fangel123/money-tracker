import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { locales, defaultLocale } from "@/i18n/routing";
import { isTemporaryAuthError } from "@/lib/supabase/errors";

/** Batas tunggu cek sesi. Kalau Supabase lambat/dijeda, jangan sampai middleware kena timeout Vercel (504). */
const AUTH_TIMEOUT_MS = 5000;

/** user = null artinya belum login; "unreachable" artinya Supabase tidak bisa dihubungi. */
async function getUserOrUnreachable(getUser: () => Promise<{ data: { user: User | null }; error: unknown }>) {
  const timeout = new Promise<"unreachable">((resolve) => setTimeout(() => resolve("unreachable"), AUTH_TIMEOUT_MS));
  const check = getUser()
    .then(({ data, error }) => (isTemporaryAuthError(error) ? "unreachable" : data.user))
    .catch(() => "unreachable" as const);
  return Promise.race([check, timeout]);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if pathname has locale prefix
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  // Redirect if no locale prefix
  if (!pathnameHasLocale) {
    const locale = defaultLocale;
    // Pertahankan query string (?type=income&page=2) saat menambahkan prefix locale
    return NextResponse.redirect(
      new URL(`/${locale}${pathname}${request.nextUrl.search}`, request.url)
    );
  }

  // 1. Perubahan sesi (diperpanjang/dihapus) dikumpulkan dulu, lalu dipasang utuh di jawaban apa pun,
  // termasuk pengalihan. Sesi besar terbagi beberapa cookie: kalau ada yang tertinggal, sesinya rusak.
  const changes: Parameters<SetAllCookies>[0] = [];
  const changeHeaders: Record<string, string> = {};
  const withSession = (response: NextResponse) => {
    changes.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    Object.entries(changeHeaders).forEach(([key, value]) => response.headers.set(key, value));
    return response;
  };

  // 2. Supabase membaca cookie dari request; perubahannya juga dipasang di request supaya halaman memakai sesi baru
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies, headers) {
          cookies.forEach(({ name, value }) => request.cookies.set(name, value));
          changes.push(...cookies);
          Object.assign(changeHeaders, headers);
        },
      },
    }
  );

  // 3. Validasi user sesi aktif
  const result = await getUserOrUnreachable(() => supabase.auth.getUser());

  // Auth routes - redirect to dashboard if already logged in
  const isAuthRoute = pathname.match(/^\/[a-z]{2}\/(login|register|forgot-password)/);

  // Supabase sedang dijeda/gangguan/membatasi permintaan: halaman login tetap tampil (formnya akan memberi tahu),
  // halaman lain diganti halaman "server sedang bangun" yang mencoba lagi otomatis.
  // Cookie sesi sengaja tidak disentuh, karena library menghapusnya saat permintaan dibatasi.
  if (result === "unreachable") {
    if (isAuthRoute) return NextResponse.next();
    return NextResponse.rewrite(new URL("/maintenance.html", request.url), { status: 503 });
  }
  const user = result;
  if (isAuthRoute && user) {
    const locale = pathname.split("/")[1];
    return withSession(NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url)));
  }

  // Reset password: dibuka dari link email (belum ada sesi saat request pertama),
  // dan tetap boleh diakses setelah sesi recovery terbentuk.
  const isPublicRoute = /^\/[a-z]{2}\/reset-password(\/|$)/.test(pathname);

  // Protected routes - semua halaman di bawah /[locale]/ kecuali halaman auth
  // butuh login (termasuk goals, debts, planner, statistics, scanner, ai-advisor)
  if (!isAuthRoute && !isPublicRoute && !user) {
    const locale = pathname.split("/")[1];
    return withSession(NextResponse.redirect(new URL(`/${locale}/login`, request.url)));
  }

  return withSession(NextResponse.next({ request: { headers: request.headers } }));
}

export const config = {
  matcher: [
    // sw.js & offline.html (PWA) harus disajikan apa adanya, tanpa prefix locale/cek login
    "/((?!api|_next/static|_next/image|favicon.ico|sw\\.js$|offline\\.html$|maintenance\\.html$|.*\\.webmanifest$|.*\\.ico$|.*\\.png$|.*\\.svg$).*)",
  ],
};