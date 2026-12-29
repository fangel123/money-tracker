import { isAuthApiError, isAuthRetryableFetchError } from "@supabase/supabase-js";

/** Server mati atau permintaan sedang dibatasi (429). Bukan berarti sesinya berakhir atau kata sandinya salah. */
export function isTemporaryAuthError(error: unknown) {
  return isAuthRetryableFetchError(error) || (isAuthApiError(error) && error.status === 429);
}
