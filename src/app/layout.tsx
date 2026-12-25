import type { Metadata, Viewport } from "next";
import { Balloon } from "@/components/balloon";
import { BottomNav, TopNav } from "@/components/nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "idea-miner",
  description: "OKKY 홍보 게시판 사이드 프로젝트 모아보기",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <TopNav />
        {children}
        <BottomNav />
        <Balloon />
      </body>
    </html>
  );
}
