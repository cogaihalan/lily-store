"use client";

import { FormEvent, useState } from "react";
import { MessageSquareHeart, Send, Star, User as UserIcon } from "lucide-react";
import { useSupabaseUser } from "@/hooks/use-supabase-user";
import type { ProductReviewItem } from "@/lib/db/products";
import { useUIStore } from "@/stores/use-ui-store";

interface ProductReviewsSectionProps {
  productId: number;
  initialReviews: ProductReviewItem[];
  initialAverageRating: number;
}

function formatDateVI(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function ProductReviewsSection({
  productId,
  initialReviews,
  initialAverageRating,
}: ProductReviewsSectionProps) {
  const openAuthModal = useUIStore((s) => s.openAuthModal);
  const [reviews, setReviews] = useState<ProductReviewItem[]>(initialReviews);
  const { user, ready: authReady } = useSupabaseUser();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [rentalFeedback, setRentalFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(
            1
          )
        )
      : initialAverageRating;

  const handleOpenLogin = () => {
    openAuthModal({ tab: "login", nextPath: `/products/${productId}#reviews` });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (comment.trim().length < 3) {
      setErrorMsg("Vui lòng nhập cảm nhận của bạn (tối thiểu 3 ký tự).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
          rentalFeedback: rentalFeedback.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Không thể gửi đánh giá.");
        return;
      }

      setReviews((prev) => [data.review as ProductReviewItem, ...prev]);
      setComment("");
      setRentalFeedback("");
      setRating(5);
      setSuccessMsg("Cảm ơn bạn đã gửi đánh giá cho Lily Store!");
    } catch {
      setErrorMsg("Lỗi kết nối, vui lòng thử lại sau.");
    } finally {
      setSubmitting(false);
    }
  };

  const displayStar = hoverRating || rating;

  return (
    <section
      id="reviews"
      className="mt-12 rounded-3xl border border-pink-border/80 bg-white p-5 shadow-2xs sm:p-8"
    >
      {/* Header + Rating Summary */}
      <div className="flex flex-col gap-4 border-b border-pink-border/70 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground sm:text-2xl">
            Đánh giá của khách hàng
          </h2>
          <p className="mt-1 text-xs text-foreground/65">
            Chia sẻ cảm nhận về phom dáng, chất liệu và trải nghiệm thuê đồ tại
            Lily Store.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border border-pink-border/70 bg-pink-surface/70 px-4 py-2.5">
          <div className="text-center">
            <span className="font-display text-2xl font-bold text-pink-primary">
              {reviewCount > 0 ? averageRating : "—"}
            </span>
            <span className="text-xs text-foreground/50">/5</span>
          </div>
          <div className="border-l border-pink-border/70 pl-3">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 ${
                    star <= Math.round(averageRating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-pink-border"
                  }`}
                />
              ))}
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-foreground/65">
              {reviewCount} đánh giá
            </p>
          </div>
        </div>
      </div>

      {/* Write Review Form */}
      <div className="mt-6 rounded-2xl border border-pink-border/70 bg-pink-surface/40 p-4 sm:p-5">
        <h3 className="text-sm font-bold text-foreground">
          Viết đánh giá của bạn
        </h3>

        {!authReady ? (
          <div className="mt-3 h-24 animate-pulse rounded-xl bg-pink-soft/50" />
        ) : !user ? (
          <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-xl border border-pink-border/70 bg-white p-4 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-foreground/75">
              Đăng nhập bằng Google hoặc email để gửi đánh giá sản phẩm và chia
              sẻ trải nghiệm thuê đồ của bạn nhé.
            </p>
            <button
              type="button"
              onClick={handleOpenLogin}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-pink-primary px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover"
            >
              <span>Đăng nhập để đánh giá</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Star Picker */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-foreground/80">
                Đánh giá của bạn:
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`Chọn ${star} sao`}
                    className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= displayStar
                          ? "fill-amber-400 text-amber-400"
                          : "text-pink-border"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs font-medium text-pink-text">
                {rating}/5 sao
              </span>
            </div>

            {/* Product Comment */}
            <div>
              <label
                htmlFor="review-comment"
                className="mb-1.5 block text-xs font-semibold text-foreground/80"
              >
                Nhận xét về sản phẩm <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="review-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Chất vải, phom dáng, màu sắc thực tế như thế nào?"
                className="w-full rounded-xl border border-pink-border bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-foreground/40 focus:border-pink-primary focus:outline-none"
                required
              />
            </div>

            {/* Optional Rental Experience Feedback */}
            <div>
              <label
                htmlFor="rental-feedback"
                className="mb-1.5 block text-xs font-semibold text-foreground/80"
              >
                Trải nghiệm thuê đồ{" "}
                <span className="font-normal text-foreground/50">
                  (không bắt buộc)
                </span>
              </label>
              <textarea
                id="rental-feedback"
                rows={2}
                value={rentalFeedback}
                onChange={(e) => setRentalFeedback(e.target.value)}
                placeholder="Độ mới của đồ, đóng gói, tư vấn size hoặc giao nhận..."
                className="w-full rounded-xl border border-pink-border bg-white px-3.5 py-2 text-sm text-foreground placeholder:text-foreground/40 focus:border-pink-primary focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600">
                {errorMsg}
              </p>
            )}
            {successMsg && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {successMsg}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-pink-primary px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-pink-primary-hover disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? "Đang gửi..." : "Gửi đánh giá"}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Reviews List */}
      <div className="mt-6 space-y-4">
        {reviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-pink-border bg-pink-surface/30 px-4 py-10 text-center">
            <MessageSquareHeart className="h-8 w-8 text-pink-primary/60" />
            <p className="mt-2 text-sm font-semibold text-foreground">
              Chưa có đánh giá nào cho mẫu này
            </p>
            <p className="mt-0.5 text-xs text-foreground/60">
              Hãy là người đầu tiên chia sẻ cảm nhận sau khi thử hoặc thuê mẫu
              này nhé!
            </p>
          </div>
        ) : (
          reviews.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-pink-border/70 bg-white p-4 transition-colors hover:border-pink-border"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {item.user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.user.avatarUrl}
                      alt={item.user.name ?? "Khách hàng"}
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded-full object-cover ring-1 ring-pink-border"
                    />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                      <UserIcon className="h-4 w-4" />
                    </span>
                  )}
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {item.user.name ?? "Khách hàng"}
                    </p>
                    <div className="mt-0.5 flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= item.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-pink-border"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
                <time className="text-[11px] text-foreground/50">
                  {formatDateVI(item.createdAt)}
                </time>
              </div>

              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-foreground/85">
                {item.comment}
              </p>

              {item.rentalFeedback && (
                <div className="mt-3 rounded-xl border border-pink-border/60 bg-pink-surface/60 px-3.5 py-2.5 text-xs text-foreground/80">
                  <span className="font-bold text-pink-text">
                    Trải nghiệm thuê:{" "}
                  </span>
                  <span>{item.rentalFeedback}</span>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
