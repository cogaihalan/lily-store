"use client";

import { create } from "zustand";
import type { RentalDays } from "@/lib/rental";
import type { LiquidationSubmission } from "@/types/store";

export type AuthModalTab = "login" | "register" | "forgot";

export interface RentalCheckoutLine {
  productId: number;
  name: string;
  imageUrl: string;
  /** Rental price per day. */
  pricePerDay: number;
  days: RentalDays;
  /** First rental day, `YYYY-MM-DD`. */
  startDate: string;
}

export interface RentalCheckoutPayload {
  lines: RentalCheckoutLine[];
  /** True when the lines come from the cart (cleared after a successful order). */
  fromCart: boolean;
}

interface OpenAuthModalOptions {
  tab?: AuthModalTab;
  /** Path (with optional query/hash) to return to after OAuth / email confirmation. */
  nextPath?: string;
}

interface UIStoreState {
  isLiquidationModalOpen: boolean;
  liquidationSubmissions: LiquidationSubmission[];

  isAuthModalOpen: boolean;
  authModalTab: AuthModalTab;
  authNextPath: string | null;

  rentalCheckout: RentalCheckoutPayload | null;

  openLiquidationModal: () => void;
  closeLiquidationModal: () => void;
  addLiquidationSubmission: (
    payload: Omit<LiquidationSubmission, "id" | "createdAt">
  ) => void;

  openAuthModal: (options?: OpenAuthModalOptions) => void;
  closeAuthModal: () => void;

  openRentalCheckout: (payload: RentalCheckoutPayload) => void;
  closeRentalCheckout: () => void;
}

export const useUIStore = create<UIStoreState>((set) => ({
  isLiquidationModalOpen: false,
  liquidationSubmissions: [],

  isAuthModalOpen: false,
  authModalTab: "login",
  authNextPath: null,

  rentalCheckout: null,

  openLiquidationModal: () => set({ isLiquidationModalOpen: true }),
  closeLiquidationModal: () => set({ isLiquidationModalOpen: false }),

  addLiquidationSubmission: (payload) =>
    set((state) => ({
      liquidationSubmissions: [
        {
          ...payload,
          id: `liq-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...state.liquidationSubmissions,
      ],
    })),

  openAuthModal: (options) =>
    set({
      isAuthModalOpen: true,
      authModalTab: options?.tab ?? "login",
      authNextPath: options?.nextPath ?? null,
    }),
  closeAuthModal: () => set({ isAuthModalOpen: false, authNextPath: null }),

  openRentalCheckout: (payload) => set({ rentalCheckout: payload }),
  closeRentalCheckout: () => set({ rentalCheckout: null }),
}));
