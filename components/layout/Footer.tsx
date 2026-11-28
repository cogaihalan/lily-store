import { InstagramFollow } from "@/components/layout/InstagramFollow";
import { Logo } from "@/components/layout/Logo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-pink-border bg-pink-header/80">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 lg:px-8">
        <Logo compact />
        <InstagramFollow />
      </div>
    </footer>
  );
}
