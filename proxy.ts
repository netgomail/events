import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-shared";

/**
 * Proxy отсекает только очевидное — запрос без cookie вообще.
 * Настоящая проверка сессии живёт в app/admin/layout.tsx: держать её здесь
 * значит ходить в базу на каждый запрос к /admin, включая статику.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path((?!login).*)", "/admin"],
};
