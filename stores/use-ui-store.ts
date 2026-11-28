"use client";

import { create } from "zustand";
import type { LiquidationSubmission } from "@/types/store";

export type AuthModalTab = "login" | "register" | "forgot";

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

  openLiquidationModal: () => void;
  closeLiquidationModal: () => void;
  addLiquidationSubmission: (
    payload: Omit<LiquidationSubmission, "id" | "createdAt">
  ) => void;

  openAuthModal: (options?: OpenAuthModalOptions) => void;
  closeAuthModal: () => void;
}

export const useUIStore = create<UIStoreState>((set) => ({
  isLiquidationModalOpen: false,
  liquidationSubmissions: [],

  isAuthModalOpen: false,
  authModalTab: "login",
  authNextPath: null,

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
}));
