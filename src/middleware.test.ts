import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { middleware } from "./middleware";
import { cookieHeader, fakeSession, readSession, sessionCookies } from "./lib/supabase/test-session";

const ORIGIN = "https://koin.test";
const HOUR = 3600;
const now = () => Math.floor(Date.now() / 1000);

type Reply = { status: number; body: unknown };
const RATE_LIMITED: Reply = { status: 429, body: { error_code: "over_request_rate_limit", msg: "Request rate limit reached" } };
const DEAD_TOKEN: Reply = { status: 400, body: { error_code: "refresh_token_not_found", msg: "Invalid Refresh Token: Refresh Token Not Found" } };

/** Supabase Auth tiruan: hanya dua alamat yang dipakai middleware. */
let replies: { token: Reply; user: Reply };
let calls: string[];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proyek.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "kunci-publik");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  calls = [];
  const fresh = fakeSession({ expiresAt: now() + HOUR, refreshToken: "baru" });
  replies = { token: { status: 200, body: fresh }, user: { status: 200, body: fresh.user } };
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const path = new URL(String(input instanceof Request ? input.url : input)).pathname;
    calls.push(path);
    const reply = path.endsWith("/token") ? replies.token : replies.user;
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "content-type": "application/json" } });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function visit(path: string, cookies: Record<string, string> = {}) {
  const request = new NextRequest(ORIGIN + path, { headers: { cookie: cookieHeader(cookies) } });
  const response = await middleware(request);
  // Cookie di browser setelah jawaban ini diterima
  const jar = { ...cookies };
  for (const c of response.cookies.getAll()) {
    if (c.value === "" || c.maxAge === 0) delete jar[c.name];
    else jar[c.name] = c.value;
  }
  const to = response.headers.get("location");
  return { status: response.status, to: to && new URL(to).pathname, page: response.headers.get("x-middleware-rewrite"), jar };
}

const expired = (favorites = 0) => sessionCookies(fakeSession({ expiresAt: now() - 60, refreshToken: "lama", favorites }));

describe("middleware: sesi login", () => {
  it("belum login diarahkan ke halaman login", async () => {
    expect(await visit("/id/dashboard")).toMatchObject({ status: 307, to: "/id/login" });
  });

  it("sesi yang masih berlaku langsung masuk", async () => {
    const cookies = sessionCookies(fakeSession({ expiresAt: now() + HOUR, refreshToken: "lama" }));
    expect(await visit("/id/dashboard", cookies)).toMatchObject({ status: 200, to: null, jar: cookies });
    expect(calls).toEqual(["/auth/v1/user"]);
  });

  it("sesi kedaluwarsa diperpanjang dan yang baru tersimpan", async () => {
    const { status, jar } = await visit("/id/dashboard", expired());
    expect(status).toBe(200);
    expect(readSession(jar)?.refresh_token).toBe("baru");
  });

  it("sesi besar (banyak favorit) tetap utuh setelah diperpanjang", async () => {
    const cookies = expired(4);
    expect(Object.keys(cookies).length).toBeGreaterThan(1);
    replies.token.body = fakeSession({ expiresAt: now() + HOUR, refreshToken: "baru", favorites: 4 });
    const { jar } = await visit("/id/dashboard", cookies);
    expect(readSession(jar)?.refresh_token).toBe("baru");

    // Halaman berikutnya cukup mengecek pengguna, tidak memperpanjang sesi lagi
    calls = [];
    await visit("/id/budgets", jar);
    expect(calls).toEqual(["/auth/v1/user"]);
  });

  it("sesi yang diperpanjang di halaman login ikut terbawa ke dashboard", async () => {
    const { to, jar } = await visit("/id/login", expired());
    expect(to).toBe("/id/dashboard");
    expect(readSession(jar)?.refresh_token).toBe("baru");
  });

  it("sesi yang sudah mati dihapus, supaya tidak dicoba terus", async () => {
    replies.token = DEAD_TOKEN;
    const { to, jar } = await visit("/id/dashboard", expired(4));
    expect(to).toBe("/id/login");
    expect(jar).toEqual({});
  });
});

describe("middleware: Supabase membatasi permintaan", () => {
  it("menampilkan halaman tunggu dan sesinya tidak dihapus", async () => {
    replies.token = RATE_LIMITED;
    const cookies = expired(4);
    const result = await visit("/id/dashboard", cookies);
    expect(result).toMatchObject({ status: 503, to: null, page: `${ORIGIN}/maintenance.html` });
    expect(result.jar).toEqual(cookies);
  });

  it("halaman login tetap tampil dan sesinya tidak dihapus", async () => {
    replies.token = RATE_LIMITED;
    const cookies = expired();
    const result = await visit("/id/login", cookies);
    expect(result).toMatchObject({ status: 200, to: null });
    expect(result.jar).toEqual(cookies);
  });

  it("berlaku juga kalau yang dibatasi pengecekan pengguna", async () => {
    replies.user = RATE_LIMITED;
    const cookies = sessionCookies(fakeSession({ expiresAt: now() + HOUR, refreshToken: "lama" }));
    expect(await visit("/id/dashboard", cookies)).toMatchObject({ status: 503, jar: cookies });
  });
});
