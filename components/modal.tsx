"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Окно поверх списка для перехваченного маршрута /events/[id].
 * Адрес в строке браузера при этом настоящий, поэтому ссылку можно
 * скопировать и отправить — откроется полная страница.
 */
export function Modal({
  children,
  fallbackHref,
}: {
  children: React.ReactNode;
  /**
   * Куда уходить, если истории нет. Перехват возможен только при переходе
   * из списка, но пользователь может перезагрузить страницу с открытым
   * окном — тогда router.back() уводить некуда.
   */
  fallbackHref: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  // Куда вернуть фокус после закрытия — иначе он улетает в начало страницы.
  const openerRef = useRef<Element | null>(null);

  function close() {
    if (window.history.length > 1) router.back();
    else router.replace(fallbackHref);
  }

  useEffect(() => {
    openerRef.current = document.activeElement;
    dialogRef.current?.focus();

    // Прокрутка списка под окном сбивает с толку: подложка ловит колесо,
    // но страница за ней всё равно едет. Проще заморозить body.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      (openerRef.current as HTMLElement | null)?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="modal-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-4 backdrop-blur-[2px] sm:p-6"
      onClick={close}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Мероприятие"
        tabIndex={-1}
        // Клик внутри карточки не должен закрывать окно.
        onClick={(event) => event.stopPropagation()}
        className="relative my-auto w-full max-w-3xl rounded-2xl bg-surface p-4 shadow-xl outline-none sm:p-6"
      >
        {/* Абсолютом, а не строкой сверху: своей строкой крестик отжимал
            содержимое вниз. Отступы совпадают с внутренними полями окна,
            поэтому он стоит вровень с содержимым, а не вжат в угол. */}
        <button
          type="button"
          onClick={close}
          aria-label="Закрыть"
          // Отступы на 4px меньше внутренних полей окна, а разница добрана
          // padding-ом кнопки: сам крестик стоит вровень с содержимым,
          // но область наведения у него больше самого значка.
          className="no-print absolute right-3 top-3 rounded-[5px] p-1 text-sm leading-none text-muted transition-colors hover:bg-background hover:text-foreground sm:right-5 sm:top-5"
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}
