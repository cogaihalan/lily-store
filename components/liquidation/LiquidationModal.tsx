"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { CheckCircle2, ImagePlus, Sparkles, Trash2, X } from "lucide-react";
import { formatVND } from "@/lib/constants";
import { useUIStore } from "@/stores/use-ui-store";

export function LiquidationModal() {
  const isOpen = useUIStore((s) => s.isLiquidationModalOpen);
  const closeModal = useUIStore((s) => s.closeLiquidationModal);
  const addSubmission = useUIStore((s) => s.addLiquidationSubmission);

  const [brand, setBrand] = useState("");
  const [liquidationPrice, setLiquidationPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [condition, setCondition] = useState("");
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, closeModal]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 6 - imagePreviews.length);
    const selected = files.slice(0, remainingSlots);

    selected.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImagePreviews((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = "";
  };

  const removeImage = (index: number) => {
    setImagePreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetForm = () => {
    setBrand("");
    setLiquidationPrice("");
    setOriginalPrice("");
    setCondition("");
    setImagePreviews([]);
    setError("");
    setSubmitted(false);
  };

  const handleClose = () => {
    resetForm();
    closeModal();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const liqNum = Number(liquidationPrice.replace(/[^\d]/g, ""));
    const origNum = Number(originalPrice.replace(/[^\d]/g, ""));

    if (!brand.trim()) {
      setError("Vui lòng nhập nhãn hiệu của sản phẩm.");
      return;
    }
    if (!liqNum || liqNum <= 0) {
      setError("Vui lòng nhập giá muốn thanh lý hợp lệ.");
      return;
    }
    if (!origNum || origNum <= 0) {
      setError("Vui lòng nhập giá gốc hợp lệ.");
      return;
    }
    if (!condition.trim()) {
      setError("Vui lòng mô tả tình trạng đồ.");
      return;
    }
    if (imagePreviews.length === 0) {
      setError("Vui lòng đính kèm ít nhất 1 hình ảnh sản phẩm.");
      return;
    }

    addSubmission({
      brand: brand.trim(),
      liquidationPrice: liqNum,
      originalPrice: origNum,
      condition: condition.trim(),
      imagePreviews,
    });

    setSubmitted(true);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 transition-opacity duration-250 ease-out ${
        isOpen
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0"
      }`}
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      aria-label="Đăng ký thanh lý sản phẩm"
    >
      <div
        className={`max-h-[90vh] w-full max-w-lg transform-gpu overflow-y-auto overscroll-contain rounded-2xl border border-pink-border bg-white shadow-2xl transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform ${
          isOpen ? "translate-y-0 scale-100" : "translate-y-4 scale-95"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-pink-border bg-pink-header/60 px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-pink-primary" />
            <h2 className="font-display text-lg font-bold text-pink-text">
              Gửi thông tin đồ thanh lý
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full p-1.5 text-pink-text transition-colors hover:bg-white/80 hover:text-pink-primary"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-foreground">
                Đã gửi yêu cầu thanh lý thành công!
              </h3>
              <p className="mt-1 text-sm text-foreground/70">
                Lily Store đã ghi nhận sản phẩm{" "}
                <span className="font-semibold text-pink-primary">{brand}</span>{" "}
                với mức giá thanh lý{" "}
                <span className="font-semibold">
                  {formatVND(Number(liquidationPrice.replace(/[^\d]/g, "")))}
                </span>
                . Chúng mình sẽ liên hệ lại với bạn sớm nhất nhé.
              </p>
            </div>
            <div className="mt-2 flex gap-2.5">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-pink-border px-4 py-2 text-sm font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
              >
                Gửi thêm món khác
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl bg-pink-primary px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-pink-primary-hover"
              >
                Đóng
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-pink-text">
                Nhãn hiệu <span className="text-pink-primary">*</span>
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="VD: LSOUL, Dottie, Zara, Local Brand..."
                className="w-full rounded-xl border border-pink-border bg-pink-surface/30 px-3.5 py-2.5 text-sm text-foreground placeholder:text-pink-text/40 focus:border-pink-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-pink-text">
                  Giá muốn thanh lý (VNĐ){" "}
                  <span className="text-pink-primary">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={liquidationPrice}
                  onChange={(e) => setLiquidationPrice(e.target.value)}
                  placeholder="VD: 450000"
                  className="w-full rounded-xl border border-pink-border bg-pink-surface/30 px-3.5 py-2.5 text-sm text-foreground placeholder:text-pink-text/40 focus:border-pink-primary focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-pink-text">
                  Giá gốc (VNĐ) <span className="text-pink-primary">*</span>
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="VD: 1500000"
                  className="w-full rounded-xl border border-pink-border bg-pink-surface/30 px-3.5 py-2.5 text-sm text-foreground placeholder:text-pink-text/40 focus:border-pink-primary focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-pink-text">
                Mô tả tình trạng đồ <span className="text-pink-primary">*</span>
              </label>
              <textarea
                rows={3}
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder="VD: Mới 98%, mặc 1 lần đi tiệc, size S, không lỗi chỉ..."
                className="w-full resize-none rounded-xl border border-pink-border bg-pink-surface/30 px-3.5 py-2.5 text-sm text-foreground placeholder:text-pink-text/40 focus:border-pink-primary focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-pink-text">
                Đính kèm ảnh sản phẩm (tối đa 6 ảnh){" "}
                <span className="text-pink-primary">*</span>
              </label>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-pink-border bg-pink-surface/40 px-4 py-5 text-center transition-colors hover:border-pink-primary hover:bg-pink-soft/50">
                <ImagePlus className="h-6 w-6 text-pink-primary" />
                <span className="text-xs font-semibold text-pink-text">
                  Nhấn để chọn ảnh từ máy tính
                </span>
                <span className="text-[11px] text-pink-text/60">
                  Hỗ trợ PNG, JPG, WEBP ({imagePreviews.length}/6 ảnh)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>

              {imagePreviews.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                  {imagePreviews.map((src, idx) => (
                    <div
                      key={idx}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-pink-border"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`Ảnh thanh lý ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Xóa ảnh"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-pink-border px-4 py-2.5 text-sm font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-xl bg-pink-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-pink-primary-hover"
              >
                Gửi thông tin thanh lý
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
