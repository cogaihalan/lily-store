"use client";

import { useSupabaseUser } from "@/hooks/use-supabase-user";
import {
  type RentalCheckoutPayload,
  useUIStore,
} from "@/stores/use-ui-store";

/**
 * Renting requires an account. Returns a function that opens the rental form
 * for logged-in users and the login modal (returning to this page) otherwise.
 */
export function useStartRentalCheckout() {
  const { user, ready } = useSupabaseUser();
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const openRentalCheckout = useUIStore((s) => s.openRentalCheckout);

  const startCheckout = (payload: RentalCheckoutPayload) => {
    if (ready && !user) {
      openAuthModal({
        tab: "login",
        nextPath: `${window.location.pathname}${window.location.search}`,
      });
      return;
    }
    openRentalCheckout(payload);
  };

  return { startCheckout, isLoggedIn: Boolean(user), ready };
}
