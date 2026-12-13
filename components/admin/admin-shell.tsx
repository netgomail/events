import Link from "next/link";
import type { User } from "@/db/schema";
import { logoutAction } from "@/app/admin/actions";

const NAV = [
  { href: "/admin", label: "Мероприятия" },
  { href: "/admin/people", label: "Сотрудники" },
  { href: "/admin/venues", label: "Залы" },
];

const ADMIN_ONLY = [{ href: "/admin/users", label: "Пользователи" }];

export function AdminShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const items = user.role === "admin" ? [...NAV, ...ADMIN_ONLY] : NAV;

  return (
    <>
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link href="/admin" className="font-semibold text-accent">
            План мероприятий · администрирование
          </Link>

          <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
            <Link href="/" className="text-muted hover:text-accent">
              Публичный план
            </Link>
            <span className="text-muted">{user.fullName}</span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-md border border-border-subtle px-3 py-1 text-muted hover:text-foreground"
              >
                Выйти
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">
        {children}
      </main>
    </>
  );
}
