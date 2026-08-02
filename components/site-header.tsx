import Image from "next/image";
import Link from "next/link";

/**
 * Шапка повторяет узнаваемую «шапку» старого плана: герб, заголовок, телефон.
 * Контакты читаются на сервере, а не через NEXT_PUBLIC_: их можно поменять
 * переменными окружения контейнера, не пересобирая образ.
 */
export function SiteHeader({ active }: { active: "current" | "archive" }) {
  const CONTACT_PHONE = process.env.CONTACT_PHONE ?? "";
  const CONTACT_PERSONS = process.env.CONTACT_PERSONS ?? "";

  const linkClass = (isActive: boolean) =>
    isActive
      ? "border-accent text-accent"
      : "border-transparent text-muted hover:text-foreground";

  return (
    <header className="border-b border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:gap-6 sm:px-6">
        <Image
          src="/gerb.gif"
          alt="Герб города Губкинского"
          width={56}
          height={70}
          className="h-14 w-auto shrink-0 sm:h-16"
          unoptimized
          priority
        />
        <div className="min-w-0 flex-1">
          <h1 className="text-balance text-base font-bold uppercase leading-snug tracking-tight text-accent sm:text-xl">
            Информация об организационных мероприятиях, проводимых
            в Администрации города
          </h1>
          {/* Телефон для справок печатается вместе с планом — так было и в старой версии. */}
          {CONTACT_PHONE && (
            <p className="mt-1 text-xs text-muted">
              Справки: {CONTACT_PHONE}
              {CONTACT_PERSONS && ` — ${CONTACT_PERSONS}`}
            </p>
          )}
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl gap-6 px-4 no-print sm:px-6">
        <Link
          href="/"
          className={`border-b-2 pb-2 text-sm font-medium transition-colors ${linkClass(active === "current")}`}
        >
          Актуальные
        </Link>
        <Link
          href="/archive"
          className={`border-b-2 pb-2 text-sm font-medium transition-colors ${linkClass(active === "archive")}`}
        >
          Прошедшие
        </Link>
      </nav>
    </header>
  );
}
