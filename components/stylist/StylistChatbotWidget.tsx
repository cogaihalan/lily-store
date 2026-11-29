"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Check,
  Coffee,
  Crown,
  ExternalLink,
  Flower2,
  Music,
  Plane,
  RotateCcw,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { RentalStatusBadge } from "@/components/rental/RentalStatusBadge";
import { INSTAGRAM_URL, formatVND, getImageUrl } from "@/lib/constants";
import type { OccasionSummary, OutfitDto } from "@/lib/db/outfits";
import { useCartStore } from "@/stores/use-cart-store";

type ChatMessage =
  | {
      id: string;
      role: "bot";
      type: "welcome";
    }
  | {
      id: string;
      role: "user";
      text: string;
    }
  | {
      id: string;
      role: "bot";
      type: "outfits";
      occasion: OccasionSummary;
      outfits: OutfitDto[];
      visibleCount: number;
    }
  | {
      id: string;
      role: "bot";
      type: "error";
      text: string;
    };

function OccasionIcon({
  icon,
  className = "h-3.5 w-3.5",
}: {
  icon: string | null;
  className?: string;
}) {
  switch (icon) {
    case "crown":
      return <Crown className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "coffee":
      return <Coffee className={className} />;
    case "plane":
      return <Plane className={className} />;
    case "flower":
      return <Flower2 className={className} />;
    case "music":
      return <Music className={className} />;
    case "snowflake":
      return <Snowflake className={className} />;
    case "sparkles":
    default:
      return <Sparkles className={className} />;
  }
}

function ChatOutfitCard({
  outfit,
  onNavigate,
}: {
  outfit: OutfitDto;
  onNavigate: () => void;
}) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const [addedAll, setAddedAll] = useState(false);
  const [addedItemIds, setAddedItemIds] = useState<Record<number, boolean>>({});

  const heroImg = getImageUrl(
    outfit.mannequinImageUrl ?? outfit.items[0]?.product.primaryImageUrl
  );

  const rentableItems = outfit.items.filter((item) => !item.product.isComing);
  const comingCount = outfit.items.length - rentableItems.length;

  const handleRentAll = () => {
    if (rentableItems.length === 0) return;
    for (const item of rentableItems) {
      addItem(item.product, "rent");
    }
    setAddedAll(true);
    window.setTimeout(() => setAddedAll(false), 2000);
  };

  const handleRentSingle = (item: OutfitDto["items"][number]) => {
    if (item.product.isComing) return;
    addItem(item.product, "rent");
    setAddedItemIds((prev) => ({ ...prev, [item.id]: true }));
    window.setTimeout(() => {
      setAddedItemIds((prev) => ({ ...prev, [item.id]: false }));
    }, 1400);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-pink-border bg-white shadow-xs">
      {/* Mannequin / Full Look Header */}
      <div className="flex gap-3 bg-pink-surface/60 p-3">
        {heroImg && (
          <div className="relative h-28 w-21 shrink-0 overflow-hidden rounded-xl border border-pink-border/70 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroImg}
              alt={outfit.title}
              className="h-full w-full object-cover object-top"
              loading="lazy"
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-1">
              {outfit.styleTag && (
                <span className="rounded-full bg-pink-soft px-2 py-0.5 text-[10px] font-bold text-pink-primary">
                  {outfit.styleTag}
                </span>
              )}
              {outfit.season && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-pink-text ring-1 ring-pink-border">
                  {outfit.season}
                </span>
              )}
            </div>
            <h4 className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-foreground">
              {outfit.title}
            </h4>
            <p className="mt-0.5 text-[11px] text-foreground/65">
              Set gồm {outfit.items.length} món phối sẵn
            </p>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-[10px] font-medium text-foreground/60">
              Tổng giá thuê/ngày cả set
            </span>
            <span className="text-xs font-bold text-pink-primary">
              {formatVND(outfit.totalRentalPrice)}
            </span>
          </div>
        </div>
      </div>

      {/* Styling Tips */}
      {outfit.stylingTips.length > 0 && (
        <div className="border-t border-pink-border/60 bg-amber-50/45 px-3 py-2.5">
          <p className="flex items-center gap-1 text-[11px] font-bold text-pink-text">
            <Wand2 className="h-3 w-3 text-pink-primary" />
            <span>Gợi ý cách phối</span>
          </p>
          <ul className="mt-1 space-y-1 text-[11px] leading-relaxed text-foreground/80">
            {outfit.stylingTips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-pink-primary" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Items in the set */}
      <div className="divide-y divide-pink-border/50 border-t border-pink-border/60 px-3">
        {outfit.items.map((item) => {
          const thumb = getImageUrl(item.product.primaryImageUrl);
          const isItemAdded = Boolean(addedItemIds[item.id]);
          return (
            <div key={item.id} className="flex items-center gap-2.5 py-2">
              <Link
                href={`/products/${item.product.id}`}
                onClick={onNavigate}
                className="relative h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-pink-border/70 bg-pink-surface"
              >
                {thumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb}
                    alt={item.product.name}
                    className="h-full w-full object-cover object-top"
                    loading="lazy"
                  />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <span className="inline-block rounded bg-pink-soft/90 px-1.5 py-0.5 text-[9px] font-bold uppercase text-pink-primary">
                  {item.role}
                </span>
                <Link
                  href={`/products/${item.product.id}`}
                  onClick={onNavigate}
                  className="mt-0.5 block truncate text-[11px] font-semibold text-foreground transition-colors hover:text-pink-primary"
                  title={item.product.name}
                >
                  {item.product.name}
                </Link>
                <p className="text-[11px] font-bold text-pink-primary">
                  {formatVND(item.product.rentalPrice)}
                  <span className="font-semibold text-pink-text/70">/ngày</span>
                </p>
                <RentalStatusBadge
                  status={item.product.rental}
                  isComing={item.product.isComing}
                />
              </div>
              <button
                type="button"
                onClick={() => handleRentSingle(item)}
                disabled={item.product.isComing}
                className={`shrink-0 cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold transition-colors disabled:cursor-not-allowed ${
                  item.product.isComing
                    ? "bg-violet-100 text-violet-700"
                    : isItemAdded
                      ? "bg-emerald-500 text-white"
                      : "border border-pink-border bg-white text-pink-text hover:border-pink-primary hover:bg-pink-soft/60 hover:text-pink-primary"
                }`}
              >
                {item.product.isComing
                  ? "Sắp về"
                  : isItemAdded
                    ? "Đã thêm"
                    : "+ Thuê"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Rent Full Set CTA */}
      <div className="flex items-center gap-2 border-t border-pink-border/60 bg-pink-surface/40 p-2.5">
        <button
          type="button"
          onClick={handleRentAll}
          disabled={rentableItems.length === 0}
          className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
            addedAll
              ? "bg-emerald-500 text-white"
              : "bg-pink-primary text-white hover:bg-pink-primary-hover"
          }`}
        >
          {addedAll ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Đã thêm cả set vào giỏ</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>
                {rentableItems.length === 0
                  ? "Set sắp về hàng"
                  : comingCount > 0
                    ? `Thuê ${rentableItems.length} món có sẵn`
                    : `Thuê cả set (${outfit.items.length} món)`}
              </span>
            </>
          )}
        </button>
        {addedAll && (
          <button
            type="button"
            onClick={() => {
              onNavigate();
              openCart();
            }}
            className="shrink-0 cursor-pointer rounded-xl border border-pink-primary bg-white px-2.5 py-2 text-[11px] font-bold text-pink-primary hover:bg-pink-soft"
          >
            Xem giỏ
          </button>
        )}
      </div>
    </div>
  );
}

const INITIAL_MESSAGES: ChatMessage[] = [
  { id: "welcome-0", role: "bot", type: "welcome" },
];

export function StylistChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [occasions, setOccasions] = useState<OccasionSummary[]>([]);
  const [occasionsLoaded, setOccasionsLoaded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [isTyping, setIsTyping] = useState(false);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const msgSeqRef = useRef(1);
  const nextId = (prefix: string) => `${prefix}-${msgSeqRef.current++}`;
  const outfitCacheRef = useRef<
    Map<string, { occasion: OccasionSummary; outfits: OutfitDto[] }>
  >(new Map());

  const loadingOccasions = isOpen && !occasionsLoaded;

  // Fetch occasions lazily the first time the chat opens
  useEffect(() => {
    if (!isOpen || occasionsLoaded) return;

    let active = true;
    fetch("/api/outfits")
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data.occasions)) {
          setOccasions(data.occasions);
        }
      })
      .catch((err) => {
        console.error("Failed to load occasions:", err);
      })
      .finally(() => {
        if (active) setOccasionsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [isOpen, occasionsLoaded]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (!isOpen) return;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isTyping, isOpen]);

  const handleSelectOccasion = async (occasion: OccasionSummary) => {
    if (isTyping) return;

    setActiveSlug(occasion.slug);
    const userMsgId = nextId("u");
    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: "user",
        text: `Mình muốn gợi ý phối đồ cho dịp "${occasion.name}"`,
      },
    ]);
    setIsTyping(true);

    try {
      const cached = outfitCacheRef.current.get(occasion.slug);
      let payload = cached;

      if (!payload) {
        const [res] = await Promise.all([
          fetch(`/api/outfits?occasion=${encodeURIComponent(occasion.slug)}`),
          new Promise((resolve) => window.setTimeout(resolve, 420)),
        ]);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error ?? "Không thể tải gợi ý phối đồ");
        }
        payload = {
          occasion: data.occasion as OccasionSummary,
          outfits: (data.outfits ?? []) as OutfitDto[],
        };
        outfitCacheRef.current.set(occasion.slug, payload);
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 260));
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextId("b"),
          role: "bot",
          type: "outfits",
          occasion: payload!.occasion,
          outfits: payload!.outfits,
          visibleCount: 2,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("e"),
          role: "bot",
          type: "error",
          text: "Ui, mình chưa tải được gợi ý cho dịp này. Bạn thử chọn lại hoặc nhắn Instagram để tụi mình tư vấn ngay nhé!",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleShowMoreOutfits = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.role === "bot" && m.type === "outfits"
          ? { ...m, visibleCount: m.visibleCount + 2 }
          : m
      )
    );
  };

  const handleResetChat = () => {
    setActiveSlug(null);
    setMessages([{ id: nextId("welcome"), role: "bot", type: "welcome" }]);
  };

  return (
    <>
      {/* Sticky Floating Trigger Button (stacked right above InstagramFloatingWidget) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở trợ lý phối đồ theo dịp"
          className="group fixed right-4 bottom-21 z-40 flex cursor-pointer items-center gap-2.5 rounded-full border border-pink-primary/40 bg-white/95 py-2 pr-4 pl-2.5 shadow-lg backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-pink-primary hover:shadow-xl sm:right-6 sm:bottom-23"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-tr from-pink-primary via-rose-400 to-fuchsia-400 text-white shadow-sm transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
            <span className="absolute -top-0.5 -right-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-primary opacity-60" />
              <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
            </span>
          </span>
          <div className="hidden text-left sm:block">
            <p className="text-xs font-bold text-foreground group-hover:text-pink-primary">
              Trợ lý phối đồ
            </p>
            <p className="text-[10px] text-foreground/65">
              Chọn dịp → Gợi ý set đồ phối sẵn
            </p>
          </div>
        </button>
      )}

      {/* Chatbot Popup Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Trợ lý phối đồ Lily Store"
          className="fixed right-3 bottom-4 z-50 flex h-[min(82vh,660px)] w-[calc(100vw-1.5rem)] max-w-md flex-col overflow-hidden rounded-3xl border border-pink-border bg-white shadow-2xl sm:right-6 sm:bottom-6"
        >
          {/* Chat Header */}
          <div className="flex items-center justify-between gap-3 bg-linear-to-r from-pink-primary via-rose-400 to-pink-primary px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-xs">
                <Sparkles className="h-5 w-5 text-white" />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold leading-tight">
                  Lily Stylist AI
                </h3>
                <p className="flex items-center gap-1.5 text-[11px] text-white/90">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  <span>Gợi ý set đồ phối sẵn theo dịp</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Bắt đầu lại cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="cursor-pointer rounded-full p-1.5 text-white/90 transition-colors hover:bg-white/20 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Đóng trợ lý phối đồ"
                className="cursor-pointer rounded-full p-1.5 text-white/90 transition-colors hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Chat Message Stream */}
          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain bg-pink-surface/35 px-3.5 py-4">
            {messages.map((msg) => {
              if (msg.role === "user") {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-pink-primary px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white shadow-2xs">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              if (msg.type === "welcome") {
                return (
                  <div key={msg.id} className="space-y-3">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-pink-border/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-foreground shadow-2xs">
                        <p className="font-semibold text-pink-heading">
                          Chào bạn! Mình là trợ lý phối đồ của Lily Store ✨
                        </p>
                        <p className="mt-1 text-foreground/80">
                          Bạn sắp đi đâu hoặc mặc cho dịp nào? Hãy chọn một dịp
                          bên dưới để mình gợi ý ngay các bộ đồ phối sẵn (như
                          mẫu ma-nơ-canh) kèm mẹo phối phụ kiện nhé!
                        </p>
                      </div>
                    </div>

                    {/* Occasion Quick-Reply Grid */}
                    <div className="pl-9">
                      {loadingOccasions ? (
                        <div className="grid grid-cols-2 gap-2">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div
                              key={i}
                              className="h-10 animate-pulse rounded-xl bg-pink-soft/60"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {occasions.map((occ) => (
                            <button
                              key={occ.id}
                              type="button"
                              onClick={() => handleSelectOccasion(occ)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-pink-border bg-white px-3 py-1.5 text-xs font-semibold text-pink-text shadow-2xs transition-all hover:border-pink-primary hover:bg-pink-primary hover:text-white"
                            >
                              <OccasionIcon
                                icon={occ.icon}
                                className="h-3.5 w-3.5 shrink-0"
                              />
                              <span>{occ.name}</span>
                              <span className="text-[10px] opacity-65">
                                ({occ.outfitCount})
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              if (msg.type === "error") {
                return (
                  <div key={msg.id} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              // Outfits bot reply
              const shown = msg.outfits.slice(0, msg.visibleCount);
              const remaining = msg.outfits.length - shown.length;

              return (
                <div key={msg.id} className="space-y-3">
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-pink-border/80 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-foreground shadow-2xs">
                      <p className="font-bold text-pink-heading">
                        Gợi ý phối đồ cho dịp {msg.occasion.name}
                      </p>
                      {msg.occasion.description && (
                        <p className="mt-0.5 text-foreground/75">
                          {msg.occasion.description}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-pink-text">
                        Mình đã chọn sẵn {msg.outfits.length} set phối hoàn
                        chỉnh cho bạn, có thể thuê lẻ từng món hoặc thuê cả set:
                      </p>
                    </div>
                  </div>

                  {/* Mannequin Outfit Cards */}
                  <div className="space-y-3 pl-2 sm:pl-9">
                    {shown.map((outfit) => (
                      <ChatOutfitCard
                        key={outfit.id}
                        outfit={outfit}
                        onNavigate={() => setIsOpen(false)}
                      />
                    ))}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => handleShowMoreOutfits(msg.id)}
                          className="cursor-pointer rounded-full border border-pink-primary bg-white px-3.5 py-1.5 text-xs font-bold text-pink-primary transition-colors hover:bg-pink-primary hover:text-white"
                        >
                          Xem thêm set khác (+{remaining})
                        </button>
                      )}
                      <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-pink-border bg-white px-3 py-1.5 text-[11px] font-semibold text-pink-text transition-colors hover:border-pink-primary hover:text-pink-primary"
                      >
                        <span>Tư vấn riêng trên Instagram</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Bot Typing Indicator */}
            {isTyping && (
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-pink-soft text-pink-primary">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm border border-pink-border/80 bg-white px-4 py-3 shadow-2xs">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-pink-primary [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-pink-primary [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-pink-primary" />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Bottom Quick-Switch Occasion Bar */}
          {occasions.length > 0 && (
            <div className="border-t border-pink-border/80 bg-white px-3 py-2.5">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-foreground/50">
                Chọn nhanh dịp mặc khác
              </p>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                {occasions.map((occ) => {
                  const isActive = activeSlug === occ.slug;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      disabled={isTyping}
                      onClick={() => handleSelectOccasion(occ)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                        isActive
                          ? "border-pink-primary bg-pink-primary text-white"
                          : "border-pink-border bg-pink-surface/60 text-pink-text hover:border-pink-primary hover:bg-white"
                      }`}
                    >
                      <OccasionIcon icon={occ.icon} className="h-3 w-3" />
                      <span>{occ.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
