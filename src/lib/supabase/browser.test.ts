// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeSession, readSession, sessionCookies } from "./test-session";
import { createBrowserSupabaseClient } from "./browser";

const jar = () => Object.fromEntries(document.cookie.split("; ").filter(Boolean).map((c) => [c.slice(0, c.indexOf("=")), decodeURIComponent(c.slice(c.indexOf("=") + 1))]));

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proyek.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "kunci-publik");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// Menyimpan favorit membuat sesi membesar: dari satu cookie menjadi beberapa potong
it("sesi yang membesar menggantikan cookie lamanya", async () => {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600;
  const before = sessionCookies(fakeSession({ expiresAt, refreshToken: "token" }));
  expect(Object.keys(before)).toHaveLength(1);
  for (const [name, value] of Object.entries(before)) document.cookie = `${name}=${encodeURIComponent(value)}; path=/`;

  const { user } = fakeSession({ expiresAt, refreshToken: "token", favorites: 8 });
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify(user), { status: 200, headers: { "content-type": "application/json" } }));

  const supabase = createBrowserSupabaseClient();
  const { error } = await supabase.auth.updateUser({ data: { favorites: user.user_metadata.favorites } });
  expect(error).toBeNull();

  expect(readSession(jar())?.user.user_metadata.favorites).toHaveLength(8);
});
