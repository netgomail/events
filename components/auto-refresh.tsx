"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Замена <meta http-equiv="Refresh" content="600"> из старой системы:
 * обновляет только данные, не сбрасывая прокрутку и введённые фильтры.
 */
export function AutoRefresh({ intervalMs = 5 * 60 * 1000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setInterval(() => {
      // На скрытой вкладке обновляться незачем — экономим соединения к БД.
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [router, intervalMs]);

  return null;
}
