import type { Metadata } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/noto-serif-display/400.css";
import "@fontsource/noto-serif-display/500.css";
import "@fontsource/noto-serif-display/600.css";
import "@fontsource/noto-serif-display/400-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Phước Homestay · Đặt phòng & đặt bàn", template: "%s · Phước Homestay" },
  description: "Phước Homestay – hai phòng nghỉ Đông Phòng, Tây Phòng và bàn ăn với set menu đổi mới mỗi ngày.",
  icons: { icon: "/favicon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
