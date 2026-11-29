import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type RequireUserResult =
  | { user: User; response?: undefined }
  | { user?: undefined; response: NextResponse };

/** Resolves the logged-in Supabase user for a route handler, or a 401/503. */
export async function requireUser(
  unauthorizedMessage = "Vui lòng đăng nhập để tiếp tục",
): Promise<RequireUserResult> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      response: NextResponse.json(
        { error: "Hệ thống đăng nhập chưa được cấu hình" },
        { status: 503 },
      ),
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      response: NextResponse.json(
        { error: unauthorizedMessage },
        { status: 401 },
      ),
    };
  }

  return { user };
}
