import type { Metadata } from "next";
import { Be_Vietnam_Pro, Quicksand } from "next/font/google";
import { AuthModal } from "@/components/auth/AuthModal";
import { EmailConfirmationWatcher } from "@/components/auth/EmailConfirmationWatcher";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { InstagramFloatingWidget } from "@/components/layout/InstagramFloatingWidget";
import { MiniCartDrawer } from "@/components/layout/MiniCartDrawer";
import { LiquidationModal } from "@/components/liquidation/LiquidationModal";
import { RentalCheckoutDialog } from "@/components/rental/RentalCheckoutDialog";
import { StylistChatbotWidget } from "@/components/stylist/StylistChatbotWidget";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const quicksand = Quicksand({
  variable: "--font-quicksand",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Lily Store | Thuê & Mua Thời Trang Thiết Kế",
  description:
    "Khám phá hơn 1.000 mẫu váy đầm, áo dài, trang phục thiết kế cho mọi dịp và phong cách tại Lily Store.",
  icons: {
    icon: "/logo.jpeg",
    shortcut: "/logo.jpeg",
    apple: "/logo.jpeg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${quicksand.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MiniCartDrawer />
        <LiquidationModal />
        <RentalCheckoutDialog />
        <AuthModal />
        <EmailConfirmationWatcher />
        <StylistChatbotWidget />
        <InstagramFloatingWidget />
      </body>
    </html>
  );
}
