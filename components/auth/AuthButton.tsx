"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, LogOut, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { useUIStore } from "@/stores/use-ui-store";

export function AuthButton() {
  const router = useRouter();
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const { user, ready } = useSupabaseUser();
  const loading = !ready;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    setMenuOpen(false);
    await supabase.auth.signOut();
    router.refresh();
  };

  if (loading) {
    return (
      <div className="h-8 w-24 animate-pulse rounded-full bg-white/60" />
    );
  }

  if (!user) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => openAuthModal({ tab: "login" })}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-border/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-pink-text whitespace-nowrap shadow-2xs transition-colors hover:border-pink-primary hover:bg-white hover:text-pink-primary"
        >
          <UserIcon className="h-3.5 w-3.5" />
          <span>Đăng nhập</span>
        </button>
        <button
          type="button"
          onClick={() => openAuthModal({ tab: "register" })}
          className="hidden cursor-pointer rounded-full bg-pink-primary px-3.5 py-1.5 text-xs font-bold text-white whitespace-nowrap shadow-2xs transition-colors hover:bg-pink-primary-hover sm:inline-flex"
        >
          Đăng ký
        </button>
      </div>
    );
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    user.email?.split("@")[0] ??
    "Thành viên";
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-border/80 bg-white/90 py-1 pr-2.5 pl-1 text-xs font-semibold text-pink-text transition-colors hover:border-pink-primary hover:bg-white"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="h-6 w-6 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
            <UserIcon className="h-3.5 w-3.5" />
          </span>
        )}
        <span className="hidden max-w-28 truncate sm:inline">
          {displayName}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-pink-text/60" />
      </button>

      {menuOpen && (
        <div className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-pink-border bg-white p-1.5 shadow-lg">
          <div className="border-b border-pink-border/60 px-3 py-2">
            <p className="truncate text-xs font-bold text-foreground">
              {displayName}
            </p>
            {user.email && (
              <p className="truncate text-[11px] text-foreground/60">
                {user.email}
              </p>
            )}
          </div>
          <Link
            href="/account/rentals"
            onClick={() => setMenuOpen(false)}
            className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-pink-text transition-colors hover:bg-pink-soft/60 hover:text-pink-primary"
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Đơn thuê của tôi</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      )}
    </div>
  );
}
