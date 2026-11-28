"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock } from "lucide-react";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import { mapAuthError } from "@/lib/supabase/auth-errors";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { SUPABASE_CONFIG_ERROR_MESSAGE } from "@/lib/supabase/config";

const MIN_PASSWORD_LENGTH = 8;

const inputClass =
  "w-full rounded-xl border border-pink-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-foreground placeholder:text-foreground/40 focus:border-pink-primary focus:outline-none";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { user, ready } = useSupabaseUser();
  const hasSession: boolean | null = ready ? user !== null : null;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(SUPABASE_CONFIG_ERROR_MESSAGE);
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Mật khẩu cần có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu nhập lại không khớp.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(mapAuthError(updateError.message));
      return;
    }
    setDone(true);
    window.setTimeout(() => {
      router.push("/");
      router.refresh();
    }, 1500);
  };

  return (
    <div className="mx-auto flex max-w-md px-4 py-14">
      <div className="w-full rounded-3xl border border-pink-border bg-white p-6 shadow-xs sm:p-8">
        <h1 className="font-display text-xl font-bold text-foreground">
          Đặt lại mật khẩu
        </h1>

        {hasSession === null ? (
          <div className="mt-5 h-32 animate-pulse rounded-2xl bg-pink-soft/60" />
        ) : !hasSession ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-foreground/75">
              Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng
              yêu cầu một liên kết mới từ mục &quot;Quên mật khẩu&quot;.
            </p>
            <Link
              href="/"
              className="inline-flex rounded-full bg-pink-primary px-5 py-2 text-xs font-bold text-white hover:bg-pink-primary-hover"
            >
              Về trang chủ
            </Link>
          </div>
        ) : done ? (
          <p
            role="status"
            className="mt-4 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-700"
          >
            Đổi mật khẩu thành công! Đang chuyển về trang chủ...
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <p className="text-xs text-foreground/65">
              Nhập mật khẩu mới cho tài khoản của bạn.
            </p>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={`Mật khẩu mới (tối thiểu ${MIN_PASSWORD_LENGTH} ký tự)`}
                autoComplete="new-password"
                required
                className={inputClass}
              />
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                autoComplete="new-password"
                required
                className={inputClass}
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-pink-primary py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Cập nhật mật khẩu</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
