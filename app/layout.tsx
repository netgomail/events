import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  // Название вкладки совпадает с шапкой: по нему ставят закладку, и раньше
  // они расходились — в шапке одно, во вкладке другое.
  title: {
    default: "План организационных мероприятий — Администрация города Губкинского",
    template: "%s — План организационных мероприятий",
  },
  // Полная официальная формулировка сохранена здесь: для поисковых систем
  // она полезна, а в шапке только занимала три строки.
  description:
    "Информация об организационных мероприятиях, проводимых в Администрации города Губкинского",
  // Иконки не перечисляем: Next сам подхватывает app/icon.png и app/apple-icon.png.
};

/**
 * Geist подключается с subset «cyrillic»: интерфейс русскоязычный, и с одним
 * только latin шрифт бы не применился — браузер молча взял бы системный.
 * Файлы шрифта Next скачивает и раздаёт сам, внешних запросов в рантайме нет.
 */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

export default function RootLayout({
  children,
  modal,
}: Readonly<{ children: React.ReactNode; modal: React.ReactNode }>) {
  return (
    <html
      lang="ru"
      className={`h-full ${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="flex min-h-full flex-col antialiased">
        {children}
        <SiteFooter />
        {/* Слот @modal: перехваченная карточка мероприятия поверх списка.
            На обычных страницах отдаёт null (см. app/@modal/default.tsx). */}
        {modal}
      </body>
    </html>
  );
}
