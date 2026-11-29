"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Lock, Mail, User as UserIcon, X } from "lucide-react";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { mapAuthError } from "@/lib/supabase/auth-errors";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { SUPABASE_CONFIG_ERROR_MESSAGE } from "@/lib/supabase/config";
import { markPendingEmailConfirm } from "@/lib/supabase/pending-confirm";
import { type AuthModalTab, useUIStore } from "@/stores/use-ui-store";

const MIN_PASSWORD_LENGTH = 8;

const inputClass =
  "w-full rounded-xl border border-pink-border bg-white py-2.5 pr-3.5 pl-10 text-sm text-foreground placeholder:text-foreground/40 focus:border-pink-primary focus:outline-none";

function AuthModalContent() {
  const router = useRouter();
  const initialTab = useUIStore((s) => s.authModalTab);
  const nextPath = useUIStore((s) => s.authNextPath);
  const closeModal = useUIStore((s) => s.closeAuthModal);

  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [closeModal]);

  const switchTab = (next: AuthModalTab) => {
    setTab(next);
    setError(null);
    setInfo(null);
    setPassword("");
    setConfirmPassword("");
  };

  const getNextPath = () => {
    const candidate =
      nextPath ?? `${window.location.pathname}${window.location.search}`;
    return candidate.startsWith("/") && !candidate.startsWith("//")
      ? candidate
      : "/";
  };

  const getCallbackUrl = (next: string) =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const handleGoogleLogin = async () => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(SUPABASE_CONFIG_ERROR_MESSAGE);
      return;
    }
    setError(null);
    setGoogleLoading(true);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: getCallbackUrl(getNextPath()) },
    });
    if (oauthError) {
      setError(mapAuthError(oauthError.message));
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(SUPABASE_CONFIG_ERROR_MESSAGE);
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (tab === "register") {
      if (!fullName.trim()) {
        setError("Vui lòng nhập họ tên của bạn.");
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
    }

    setLoading(true);
    try {
      if (tab === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(mapAuthError(signInError.message));
          return;
        }
        closeModal();
        router.refresh();
        return;
      }

      if (tab === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: getCallbackUrl(getNextPath()),
          },
        });
        if (signUpError) {
          setError(mapAuthError(signUpError.message));
          return;
        }
        // Supabase returns an obfuscated user with no identities when the email already exists.
        if (data.user && (data.user.identities?.length ?? 0) === 0) {
          setError(
            "Email này đã được đăng ký. Hãy đăng nhập hoặc dùng chức năng quên mật khẩu."
          );
          return;
        }
        if (data.session) {
          closeModal();
          router.refresh();
          return;
        }
        markPendingEmailConfirm();
        setInfo(
          `Chúng tôi đã gửi email xác nhận tới ${cleanEmail}. Vui lòng bấm vào liên kết trong email để hoàn tất đăng ký. Trang này sẽ tự cập nhật khi bạn xác nhận xong.`
        );
        return;
      }

      // forgot password
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        { redirectTo: getCallbackUrl("/auth/reset-password") }
      );
      if (resetError) {
        setError(mapAuthError(resetError.message));
        return;
      }
      setInfo(
        `Nếu ${cleanEmail} đã đăng ký, bạn sẽ nhận được email hướng dẫn đặt lại mật khẩu trong ít phút.`
      );
    } catch {
      setError("Lỗi kết nối, vui lòng thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  const title =
    tab === "login"
      ? "Đăng nhập"
      : tab === "register"
        ? "Tạo tài khoản"
        : "Quên mật khẩu";
  const subtitle =
    tab === "login"
      ? "Đăng nhập để đánh giá sản phẩm và chia sẻ trải nghiệm thuê đồ."
      : tab === "register"
        ? "Đăng ký tài khoản Lily Store chỉ trong vài giây."
        : "Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.";
  const submitLabel =
    tab === "login"
      ? "Đăng nhập"
      : tab === "register"
        ? "Đăng ký"
        : "Gửi liên kết đặt lại";

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative max-h-full w-full max-w-md overflow-y-auto rounded-3xl border border-pink-border bg-white p-6 shadow-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={closeModal}
          aria-label="Đóng"
          className="absolute top-4 right-4 cursor-pointer rounded-full p-1.5 text-foreground/50 transition-colors hover:bg-pink-soft hover:text-pink-primary"
        >
          <X className="h-4 w-4" />
        </button>

        {tab === "forgot" && (
          <button
            type="button"
            onClick={() => switchTab("login")}
            className="mb-2 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-pink-text hover:text-pink-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại đăng nhập
          </button>
        )}

        <h2 className="font-display text-xl font-bold text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-foreground/65">
          {subtitle}
        </p>

        {tab !== "forgot" && (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || loading}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-pink-border bg-white py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-pink-primary hover:bg-pink-surface/60 disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <GoogleIcon className="h-4 w-4" />
              )}
              <span>Tiếp tục với Google</span>
            </button>

            <div className="my-4 flex items-center gap-3 text-[11px] text-foreground/45">
              <span className="h-px flex-1 bg-pink-border/70" />
              <span>hoặc dùng email</span>
              <span className="h-px flex-1 bg-pink-border/70" />
            </div>
          </>
        )}

        <form
          onSubmit={handleSubmit}
          className={`space-y-3 ${tab === "forgot" ? "mt-5" : ""}`}
        >
          {tab === "register" && (
            <div className="relative">
              <UserIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Họ và tên"
                autoComplete="name"
                required
                className={inputClass}
              />
            </div>
          )}

          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>

          {tab !== "forgot" && (
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  tab === "register"
                    ? `Mật khẩu (tối thiểu ${MIN_PASSWORD_LENGTH} ký tự)`
                    : "Mật khẩu"
                }
                autoComplete={
                  tab === "register" ? "new-password" : "current-password"
                }
                required
                className={inputClass}
              />
            </div>
          )}

          {tab === "register" && (
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-pink-text/50" />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                required
                className={inputClass}
              />
            </div>
          )}

          {tab === "login" && (
            <div className="text-right">
              <button
                type="button"
                onClick={() => switchTab("forgot")}
                className="cursor-pointer text-xs font-semibold text-pink-text hover:text-pink-primary hover:underline"
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600"
            >
              {error}
            </p>
          )}
          {info && (
            <p
              role="status"
              className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700"
            >
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-pink-primary py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitLabel}</span>
          </button>
        </form>

        {tab !== "forgot" && (
          <p className="mt-5 text-center text-xs text-foreground/65">
            {tab === "login" ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
            <button
              type="button"
              onClick={() => switchTab(tab === "login" ? "register" : "login")}
              className="cursor-pointer font-bold text-pink-primary hover:underline"
            >
              {tab === "login" ? "Đăng ký ngay" : "Đăng nhập"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export function AuthModal() {
  const isOpen = useUIStore((s) => s.isAuthModalOpen);
  if (!isOpen) return null;
  return <AuthModalContent />;
}
