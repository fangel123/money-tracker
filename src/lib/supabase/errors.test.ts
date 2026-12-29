import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js";
import { expect, it } from "vitest";
import { isTemporaryAuthError } from "./errors";

it("server mati atau permintaan dibatasi adalah gangguan sementara", () => {
  expect(isTemporaryAuthError(new AuthRetryableFetchError("fetch failed", 0))).toBe(true);
  expect(isTemporaryAuthError(new AuthApiError("Request rate limit reached", 429, "over_request_rate_limit"))).toBe(true);
});

it("belum login, sesi mati, dan kata sandi salah bukan gangguan", () => {
  expect(isTemporaryAuthError(null)).toBe(false);
  expect(isTemporaryAuthError(new AuthSessionMissingError())).toBe(false);
  expect(isTemporaryAuthError(new AuthApiError("Invalid Refresh Token", 400, "refresh_token_not_found"))).toBe(false);
  expect(isTemporaryAuthError(new AuthApiError("Invalid login credentials", 400, "invalid_credentials"))).toBe(false);
});
