import Image from "next/image";
import Link from "next/link";
import type { User } from "@/db/schema";
import { logoutAction } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { CalendarIcon, LogoutIcon } from "@/components/icons";

export function AdminShell({ user, children }: { user: User; children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-border-subtle bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6 xl:gap-x-8">
          <Link
            href="/admin"
            className="flex items-center gap-3 font-semibold tracking-tight sm:text-lg"
          >
            <Image
              src="/gerb.png"
              alt=""
              width={130}
              height={160}
              className="h-10 w-auto"
              priority
            />
            Кабинет сотрудника
          </Link>
          <AdminNav canManageUsers={user.role === "admin"} />
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="control" aria-label="Публичный план" title="Публичный план">
              <CalendarIcon className="size-4" />
              <span className="hidden sm:inline">Публичный план</span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                aria-label="Выйти"
                title={`Выйти · ${user.fullName}`}
                className="grid size-10 place-items-center rounded-lg text-muted hover:bg-background hover:text-foreground"
              >
                <LogoutIcon />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">{children}</main>
    </>
  );
}
