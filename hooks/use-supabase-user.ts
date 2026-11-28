"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

/**
 * Subscribes to the Supabase auth session in the browser.
 * `ready` is false until the first session check completes
 * (or true immediately when Supabase isn't configured).
 */
export function useSupabaseUser() {
  const [state, setState] = useState<{ user: User | null; checked: boolean }>({
    user: null,
    checked: false,
  });

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) setState({ user: data.user ?? null, checked: true });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setState({ user: session?.user ?? null, checked: true });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const isConfigured = getSupabaseConfig().isConfigured;

  return {
    user: state.user,
    ready: state.checked || !isConfigured,
  };
}
