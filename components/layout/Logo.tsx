import Image from "next/image";
import Link from "next/link";

interface LogoProps {
  compact?: boolean;
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 focus:outline-none"
      aria-label="Lily Store - Trang chủ"
    >
      <span
        className={`relative overflow-hidden rounded-xl border border-pink-border bg-white shadow-xs transition-transform duration-200 group-hover:scale-105 ${
          compact ? "h-11 w-11" : "h-13 w-13"
        }`}
      >
        <Image
          src="/logo.jpeg"
          alt="Lily Store logo"
          fill
          sizes="52px"
          className="object-cover"
          priority
        />
      </span>
      <div className="flex flex-col leading-tight">
        <span
          className={`font-display font-bold tracking-tight text-pink-heading ${
            compact ? "text-base" : "text-lg"
          }`}
        >
          Lily Store
        </span>
        <span className="text-[11px] font-medium tracking-wider text-pink-text/80 uppercase">
          Rent &amp; Style Boutique
        </span>
      </div>
    </Link>
  );
}
