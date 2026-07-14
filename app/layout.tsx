import type { Metadata } from "next";
import { Outfit, Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-noto-sans-kr",
});

export const metadata: Metadata = {
  title: "순수유자 영농 아카이빙 & 관제 시스템",
  description: "유기농 유자 농가 및 묘목 아카이빙 및 실시간 환경 관제 대시보드 시스템 MVP",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className={`${outfit.variable} ${notoSansKr.variable} h-full bg-slate-950 text-slate-100 antialiased flex flex-col`}>
        {children}
      </body>
    </html>
  );
}
