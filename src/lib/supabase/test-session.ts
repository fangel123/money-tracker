import { createChunks } from "@supabase/ssr";

/** Alat bantu tes: sesi Supabase tiruan yang bentuk dan ukurannya mirip sesi asli. */
const COOKIE = "sb-proyek-auth-token";
const ID = "00000000-0000-4000-8000-000000000001";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

export function fakeMetadata(favorites = 0) {
  return {
    email: "nama.contoh@example.com",
    email_verified: true,
    full_name: "Nama Contoh",
    payday: 25,
    reminders: { debt: false, budget: false },
    sub: ID,
    ...(favorites > 0 && {
      favorites: Array.from({ length: favorites }, (_, i) => ({ id: ID, note: `Kopi susu ${i}`, amount: 18000, account_id: ID, category_id: ID })),
    }),
  };
}

export function fakeSession({ expiresAt, refreshToken, favorites = 0 }: { expiresAt: number; refreshToken: string; favorites?: number }) {
  const user_metadata = fakeMetadata(favorites);
  const app_metadata = { provider: "email", providers: ["email"] };
  const at = "2026-12-01T00:00:00Z";
  const claims = { sub: ID, aud: "authenticated", role: "authenticated", exp: expiresAt, email: user_metadata.email, app_metadata, user_metadata, session_id: ID };
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.${"x".repeat(43)}`,
    refresh_token: refreshToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: {
      id: ID, aud: "authenticated", role: "authenticated", email: user_metadata.email, app_metadata, user_metadata, created_at: at, updated_at: at,
      identities: [{ identity_id: ID, id: ID, user_id: ID, provider: "email", identity_data: { email: user_metadata.email, sub: ID }, created_at: at, updated_at: at }],
    },
  };
}

type Session = ReturnType<typeof fakeSession>;

/** Cookie yang tersimpan di browser untuk sesi ini; yang besar terbagi beberapa potong. */
export function sessionCookies(session: Session): Record<string, string> {
  return Object.fromEntries(createChunks(COOKIE, JSON.stringify(session)).map((c) => [c.name, c.value]));
}

export function cookieHeader(cookies: Record<string, string>) {
  return Object.entries(cookies).map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; ");
}

/** Baca balik sesinya seperti yang dilakukan library; null kalau cookienya rusak atau tidak ada. */
export function readSession(cookies: Record<string, string>): Session | null {
  let raw = cookies[COOKIE] ?? "";
  if (!raw) for (let i = 0; cookies[`${COOKIE}.${i}`]; i++) raw += cookies[`${COOKIE}.${i}`];
  try {
    return JSON.parse(raw.startsWith("base64-") ? Buffer.from(raw.slice(7), "base64url").toString() : raw);
  } catch {
    return null;
  }
}
