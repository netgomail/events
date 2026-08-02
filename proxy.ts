import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-shared";

/**
 * Требует ли путь входа. Повторяет прежний matcher `/admin/:path((?!login).*)`:
 * сама страница входа должна открываться без сессии, иначе редирект зациклится.
 */
function needsAuth(pathname: string): boolean {
  if (pathname === "/admin") return true;
  return pathname.startsWith("/admin/") && !pathname.startsWith("/admin/login");
}

/**
 * Content-Security-Policy собирается на каждый запрос, потому что несёт
 * одноразовый nonce для скриптов Next.
 *
 * `style-src` вынужденно с 'unsafe-inline': цвета органов задаются атрибутом
 * style (`style={{ backgroundColor: accent.tint }}`), а nonce на атрибуты
 * не распространяется — со строгой политикой вся цветовая маркировка пропала бы.
 * Скрипты при этом остаются под nonce, а это главное: своего HTML приложение
 * нигде не вставляет, весь текст экранирует React.
 *
 * upgrade-insecure-requests намеренно нет: приложение разворачивается во
 * внутренней сети по http, и директива сломала бы все запросы.
 */
function buildCsp(nonce: string, isDev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    // В разработке Next держит websocket для горячей перезагрузки.
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID();
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");
  const { pathname } = request.nextUrl;

  // Отсекается только очевидное — запрос без cookie вообще. Настоящая
  // проверка сессии живёт в app/admin/(protected)/layout.tsx: держать её
  // здесь значит ходить в базу на каждый запрос, включая статику.
  if (needsAuth(pathname) && !request.cookies.has(SESSION_COOKIE)) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    const redirect = NextResponse.redirect(loginUrl);
    redirect.headers.set("Content-Security-Policy", csp);
    return redirect;
  }

  // nonce уходит и в запрос — оттуда его берёт Next для своих <script>.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    /*
     * Все страницы, кроме статики и картинок: им политика не нужна, а лишний
     * проход proxy на каждый файл — заметная трата.
     */
    {
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|gif|svg|ico|webp)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
