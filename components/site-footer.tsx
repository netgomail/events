import { APP_TZ } from "@/lib/time";

export function SiteFooter() {
  const year = new Intl.DateTimeFormat("ru-RU", {
    year: "numeric",
    timeZone: APP_TZ,
  }).format(new Date());

  return (
    <footer className="no-print mt-auto border-t border-border-subtle bg-surface text-xs leading-5 text-muted">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-x-6 gap-y-1 px-4 py-4 text-center sm:flex-row sm:px-6">
        <p>© Администрация города Губкинского, {year}</p>
        <p>
          Разработка — <span className="font-medium text-foreground">УИТиС, Мингажев Д.И.</span>
        </p>
      </div>
    </footer>
  );
}
