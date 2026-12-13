"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  ["/admin", "Мероприятия"],
  ["/admin/people", "Сотрудники"],
  ["/admin/venues", "Залы"],
  ["/admin/users", "Пользователи"],
];

export function AdminNav({ canManageUsers }: { canManageUsers: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Разделы кабинета"
      className="order-last flex w-full flex-wrap justify-between text-xs sm:justify-start sm:gap-1 sm:text-sm lg:order-none lg:w-auto"
    >
      {sections.map(([href, label]) => {
        if (href === "/admin/users" && !canManageUsers) return null;
        const active =
          pathname === href || (href === "/admin" && pathname.startsWith("/admin/events/"));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="rounded-lg px-1 py-2 sm:px-2.5 font-medium text-muted hover:bg-background hover:text-foreground aria-[current=page]:bg-blue-50 aria-[current=page]:text-accent"
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
