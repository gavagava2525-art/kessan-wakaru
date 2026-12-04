import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "けっさんワカル | 決算書を中学生にもわかる言葉で",
  description: "決算書をアップロードするだけで、会社の今とこれからの打ち手をやさしく解説します。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
