import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "陕西电力交易中心 - 量化交易风险智能识别与监测预警系统",
  description: "量化交易风险智能识别与监测预警系统低保真交互原型",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="h-full flex flex-col">{children}</body>
    </html>
  );
}
