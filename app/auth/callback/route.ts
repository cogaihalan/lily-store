import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { syncSupabaseUserToDb } from "@/lib/supabase/sync-user";

/** Only allow same-site relative paths (blocks `//evil.com` and absolute URLs). */
function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const safeNext = getSafeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user) {
        try {
          await syncSupabaseUserToDb(data.user);
        } catch (syncErr) {
          console.error("Failed to sync user to DB:", syncErr);
        }
      }
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
