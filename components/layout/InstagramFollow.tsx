import { INSTAGRAM_URL } from "@/lib/constants";

interface InstagramFollowProps {
  className?: string;
}

export function InstagramFollow({ className = "" }: InstagramFollowProps) {
  return (
    <a
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 rounded-full border border-pink-border/80 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-pink-text whitespace-nowrap transition-colors hover:border-pink-primary hover:bg-white hover:text-pink-primary ${className}`}
    >
      <span>Theo dõi chúng tôi</span>
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-linear-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shadow-xs">
        <svg
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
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
    </a>
  );
}
