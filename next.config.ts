import type { NextConfig } from "next";

/**
 * Заголовки, одинаковые для всех ответов. Content-Security-Policy сюда не
 * попадает: он несёт одноразовый nonce и собирается в proxy.ts на каждый запрос.
 *
 * HSTS включается переменной ENABLE_HSTS=1 и намеренно выключен по умолчанию.
 * Приложение разворачивается во внутренней сети, часто по http; браузер
 * запоминает HSTS надолго, и если потом поднять https с самоподписанным
 * сертификатом, обойти предупреждение будет уже нельзя.
 */
const securityHeaders = [
  // Не угадывать тип содержимого вопреки Content-Type.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Запрет встраивания в чужой фрейм — дублирует frame-ancestors из CSP
  // для браузеров, которые её не поддерживают.
  { key: "X-Frame-Options", value: "DENY" },
  // На внешние сайты уходит только домен, без пути и параметров поиска.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Приложению не нужны ни камера, ни микрофон, ни геопозиция.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  ...(process.env.ENABLE_HSTS === "1"
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  /**
   * standalone кладёт в .next/standalone сервер вместе с реально нужными
   * модулями — итоговый образ не тащит весь node_modules.
   */
  output: "standalone",

  /** Версия Next в заголовке ответа облегчает подбор эксплойта. */
  poweredByHeader: false,

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
