import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./providers/auth-provider";

export const metadata: Metadata = {
  title: "就活ボード",
  description: "本選考と夏・秋・冬インターンの進捗、締切、企業マイページ情報を管理できる就活管理アプリ。",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
