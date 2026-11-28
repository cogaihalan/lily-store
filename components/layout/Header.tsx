"use client";

import { FormEvent, Suspense, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Menu, Search, ShoppingBag } from "lucide-react";
import { AuthButton } from "@/components/auth/AuthButton";
import { InstagramFollow } from "@/components/layout/InstagramFollow";
import { Logo } from "@/components/layout/Logo";
import { MegaMenu } from "@/components/layout/MegaMenu";
import { MobileNavDrawer } from "@/components/layout/MobileNavDrawer";
import { useCartStore } from "@/stores/use-cart-store";

const emptySubscribe = () => () => {};

export function Header() {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const items = useCartStore((s) => s.items);
  const toggleCart = useCartStore((s) => s.toggleCart);

  const totalItems = hydrated
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (q) {
      router.push(`/all-categories?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/all-categories");
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-pink-border bg-pink-header shadow-xs">
        {/* Top Bar: Logo Left, Follow Us + Auth Right */}
        <div className="border-b border-pink-border/70 bg-pink-header-top/60">
          <div className="mx-auto flex max-w-7xl justify-between gap-4 px-4 py-2 items-center sm:px-6 lg:px-8">
            <Logo compact />
            <div className="flex items-center gap-2">
              <InstagramFollow className="hidden! sm:inline-flex!" />
              <Suspense
                fallback={
                  <div className="h-8 w-24 animate-pulse rounded-full bg-white/60" />
                }
              >
                <AuthButton />
              </Suspense>
            </div>
          </div>
        </div>

        {/* Main Navigation Bar: MegaMenu + Search + Mini Cart on far right */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:items-start lg:px-8">
          {/* Hamburger (mobile + tablet) */}
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Mở menu"
            aria-haspopup="dialog"
            className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-pink-border/80 bg-white/80 p-2.5 text-pink-primary transition-all hover:border-pink-primary hover:bg-white lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Hover-based MegaMenu (desktop only) */}
          <div className="hidden lg:block">
            <MegaMenu />
          </div>

          <div className="flex flex-1 items-center justify-end gap-3 lg:flex-initial">
            <form
              onSubmit={handleSearch}
              className="flex w-full overflow-hidden rounded-xl border border-pink-border bg-white shadow-2xs focus-within:border-pink-primary lg:w-80"
            >
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nhập tên hoặc mã sản phẩm..."
                className="w-full px-3.5 py-2 text-xs text-foreground placeholder:text-pink-text/50 focus:outline-none"
              />
              <button
                type="submit"
                className="flex shrink-0 cursor-pointer items-center gap-1 border-l border-pink-border bg-pink-surface px-3.5 py-2 text-xs font-semibold text-pink-text transition-colors hover:bg-pink-primary hover:text-white"
              >
                <span>Tìm kiếm</span>
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Mini Cart trigger at far right */}
            <button
              type="button"
              onClick={toggleCart}
              className="relative flex shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border border-pink-border/80 bg-white/80 px-3 py-1.5 text-pink-primary transition-all hover:border-pink-primary hover:bg-white"
              aria-label="Mở giỏ hàng"
            >
              <ShoppingBag className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pink-primary px-1 text-[10px] font-bold text-white shadow-sm">
                  {totalItems > 99 ? "99+" : totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
      <MobileNavDrawer
        open={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />
    </>
  );
}
