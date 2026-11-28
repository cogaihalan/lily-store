/**
 * Supabase public configuration.
 *
 * Uses the new publishable key (`sb_publishable_...`). It is safe to expose
 * to the browser. The secret key (`sb_secret_...`) must NEVER use the
 * NEXT_PUBLIC_ prefix and is not used anywhere in this app.
 */
export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

  return {
    url,
    publishableKey,
    isConfigured: Boolean(url && publishableKey),
  };
}

export const SUPABASE_CONFIG_ERROR_MESSAGE =
  "Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY trong file .env";
