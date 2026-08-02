import Image from "next/image";

/**
 * Шапка повторяет узнаваемую «шапку» старого плана: герб, заголовок, телефон.
 * Контакты читаются на сервере, а не через NEXT_PUBLIC_: их можно поменять
 * переменными окружения контейнера, не пересобирая образ.
 *
 * Переключатель разделов живёт не здесь, а в панели над списком — рядом
 * с фильтром, к которому он по смыслу и относится (см. ListToolbar).
 */
export function SiteHeader() {
  const CONTACT_PHONE = process.env.CONTACT_PHONE ?? "";
  const CONTACT_PERSONS = process.env.CONTACT_PERSONS ?? "";

  return (
    <header className="border-b border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:gap-6 sm:px-6">
        <Image
          src="/gerb.png"
          alt="Герб города Губкинского"
          width={130}
          height={160}
          className="h-14 w-auto shrink-0 sm:h-16"
          priority
        />
        <div className="min-w-0 flex-1">
          {/* Короткое название вместо прежнего «Информация об организационных
              мероприятиях, проводимых в Администрации города»: смысл несли
              два словосочетания из семидесяти шести знаков, а «планом» эту
              страницу и называют — так она звалась во вкладке старой системы.
              Слово «организационных» оставлено намеренно: без него заголовок
              читается как афиша городских праздников. */}
          <h1 className="text-base font-bold uppercase leading-snug tracking-tight text-accent sm:text-xl">
            План организационных мероприятий
          </h1>
          <p className="text-sm text-muted">Администрация города Губкинского</p>
          {/* Телефон для справок печатается вместе с планом — так было и в старой версии. */}
          {CONTACT_PHONE && (
            <p className="mt-1 text-xs text-muted">
              Справки: {CONTACT_PHONE}
              {CONTACT_PERSONS && ` — ${CONTACT_PERSONS}`}
            </p>
          )}
        </div>
      </div>

    </header>
  );
}
