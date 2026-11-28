import { INSTAGRAM_URL } from "@/lib/constants";

export function InstagramFloatingWidget() {
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Truy cập Instagram để được tư vấn chi tiết hơn"
      className="group fixed right-4 bottom-5 z-40 flex items-center gap-2.5 rounded-full border border-pink-border bg-white/95 py-2 pr-4 pl-2.5 shadow-lg backdrop-blur-xs transition-all hover:-translate-y-0.5 hover:border-pink-primary hover:shadow-xl sm:right-6 sm:bottom-6"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shadow-sm transition-transform group-hover:scale-105">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      </span>
      <div className="hidden text-left sm:block">
        <p className="text-xs font-bold text-foreground group-hover:text-pink-primary">
          Tư vấn qua Instagram
        </p>
        <p className="text-[10px] text-foreground/65">
          Truy cập để được tư vấn chi tiết hơn
        </p>
      </div>
    </a>
  );
}
