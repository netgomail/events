/**
 * Константы, нужные и серверу, и middleware. Отдельный модуль потому,
 * что lib/auth.ts помечен server-only и в edge-рантайм не импортируется.
 */
export const SESSION_COOKIE = "planner_session";
