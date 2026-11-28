"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getImageUrl } from "@/lib/constants";
import type { CartItem, CartMode, Product } from "@/types/store";

interface CartStoreState {
  items: CartItem[];
  isOpen: boolean;

  addItem: (product: Product, mode: CartMode) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,

      addItem: (product, mode) =>
        set((state) => {
          const key = `${product.id}-${mode}`;
          const unitPrice =
            mode === "rent"
              ? product.rentalPrice
              : product.salePrice ?? product.originalPrice ?? product.rentalPrice;

          const existing = state.items.find((item) => item.key === key);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.key === key
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              ),
            };
          }

          const newItem: CartItem = {
            key,
            productId: product.id,
            productCode: product.productCode.trim(),
            name: product.name.trim(),
            imageUrl: getImageUrl(product.primaryImageUrl),
            mode,
            unitPrice,
            quantity: 1,
          };

          return { items: [newItem, ...state.items] };
        }),

      removeItem: (key) =>
        set((state) => ({
          items: state.items.filter((item) => item.key !== key),
        })),

      updateQuantity: (key, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((item) => item.key !== key) };
          }
          return {
            items: state.items.map((item) =>
              item.key === key ? { ...item, quantity } : item
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
    }),
    {
      name: "lily-store-cart-v1",
      partialize: (state) => ({ items: state.items }),
    }
  )
);
