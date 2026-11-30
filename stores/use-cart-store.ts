"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { IMAGE_SIZE, getImageUrl } from "@/lib/constants";
import {
  DEFAULT_RENTAL_DAYS,
  quoteRental,
  type RentalDays,
} from "@/lib/rental";
import type { CartItem, CartMode, Product } from "@/types/store";

export interface RentalOptions {
  days?: RentalDays;
  /** First rental day, `YYYY-MM-DD`. */
  startDate?: string | null;
  availableFrom?: string;
}

interface CartStoreState {
  items: CartItem[];
  isOpen: boolean;

  addItem: (product: Product, mode: CartMode, options?: RentalOptions) => void;
  setRentalOptions: (key: string, options: RentalOptions) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
}

/** What a cart line costs: rent = days x price/day - discount, buy = price x qty. */
export function getCartLineTotal(item: CartItem): number {
  if (item.mode === "rent") {
    return quoteRental(item.unitPrice, item.rentalDays ?? DEFAULT_RENTAL_DAYS)
      .total;
  }
  return item.unitPrice * item.quantity;
}

export const useCartStore = create<CartStoreState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,

      addItem: (product, mode, options) =>
        set((state) => {
          if (mode === "rent" && product.isComing) return state;

          const key = `${product.id}-${mode}`;
          const existing = state.items.find((item) => item.key === key);

          // A physical item can only be rented once per order: update its options.
          if (existing && mode === "rent") {
            return {
              items: state.items.map((item) =>
                item.key === key
                  ? {
                      ...item,
                      rentalDays: options?.days ?? item.rentalDays,
                      startDate:
                        options?.startDate !== undefined
                          ? options.startDate
                          : item.startDate,
                      availableFrom:
                        product.rental?.availableFrom ?? item.availableFrom,
                    }
                  : item,
              ),
            };
          }

          if (existing) {
            return {
              items: state.items.map((item) =>
                item.key === key
                  ? { ...item, quantity: item.quantity + 1 }
                  : item,
              ),
            };
          }

          const unitPrice =
            mode === "rent"
              ? product.rentalPrice
              : (product.salePrice ??
                product.originalPrice ??
                product.rentalPrice);

          const newItem: CartItem = {
            key,
            productId: product.id,
            productCode: product.productCode.trim(),
            name: product.name.trim(),
            imageUrl: getImageUrl(product.primaryImageUrl, IMAGE_SIZE.thumb),
            mode,
            unitPrice,
            quantity: 1,
            ...(mode === "rent"
              ? {
                  rentalDays: options?.days ?? DEFAULT_RENTAL_DAYS,
                  startDate:
                    options?.startDate ?? product.rental?.availableFrom ?? null,
                  availableFrom: product.rental?.availableFrom,
                }
              : {}),
          };

          return { items: [newItem, ...state.items] };
        }),

      setRentalOptions: (key, options) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.key === key && item.mode === "rent"
              ? {
                  ...item,
                  rentalDays: options.days ?? item.rentalDays,
                  startDate:
                    options.startDate !== undefined
                      ? options.startDate
                      : item.startDate,
                  availableFrom: options.availableFrom ?? item.availableFrom,
                }
              : item,
          ),
        })),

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
              // Rent lines are always a single item.
              item.key === key && item.mode === "buy"
                ? { ...item, quantity }
                : item,
            ),
          };
        }),

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
    }),
    {
      // v2: rental prices changed and rent lines now carry days / start date.
      name: "lily-store-cart-v2",
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
