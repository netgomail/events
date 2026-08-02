import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-shared";

/**
 * Middleware отсекает только очевидное — запрос без cookie вообще.
 * Проверять сессию в базе здесь нельзя (edge-рантайм), поэтому настоящая
 * проверка живёт в app/admin/layout.tsx, который выполняется на сервере.
 */
export function middleware(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const loginUrl = new URL("/admin/login", request.url);
  loginUrl.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path((?!login).*)", "/admin"],
};
