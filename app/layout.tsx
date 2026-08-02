import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "План мероприятий — Администрация города Губкинского",
    template: "%s — План мероприятий",
  },
  description:
    "Информация об организационных мероприятиях, проводимых в Администрации города Губкинского",
  icons: { icon: "/gerb.gif" },
};

/**
 * Шрифт — системный: Geist из скаффолда подключался с subset latin и
 * не покрывает кириллицу, а весь интерфейс здесь русскоязычный.
 */
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
