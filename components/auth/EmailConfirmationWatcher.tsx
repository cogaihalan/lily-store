"use client";

import { useEffect } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  clearPendingEmailConfirm,
  isPendingEmailConfirm,
} from "@/lib/supabase/pending-confirm";

const POLL_INTERVAL_MS = 2000;

/**
 * After sign-up, the user confirms their email in another tab. That tab sets
 * the session cookie, which this tab can read. Once a session appears here,
 * reload so the header and client components pick up the logged-in state.
 */
export function EmailConfirmationWatcher() {
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;

    const check = async () => {
      if (cancelled || !isPendingEmailConfirm()) return;
      const { data } = await supabase.auth.getSession();
      if (cancelled || !data.session) return;
      clearPendingEmailConfirm();
      window.location.reload();
    };

    const interval = window.setInterval(check, POLL_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  return null;
}
