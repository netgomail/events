import Image from "next/image";
import Link from "next/link";
import { UserIcon } from "@/components/icons";

export function SiteHeader() {
  const phone = process.env.CONTACT_PHONE;
  const contacts = process.env.CONTACT_PERSONS;

  return (
    <header className="border-b border-border-subtle bg-surface">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-3 font-semibold leading-tight tracking-tight sm:text-lg"
        >
          <Image src="/gerb.png" alt="" width={130} height={160} className="h-11 w-auto" priority />
          Администрация города Губкинского
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-6">
          {phone && (
            <div className="hidden text-right text-xs text-muted lg:block print:block">
              <p className="text-sm font-medium text-foreground">Справки {phone}</p>
              {contacts}
            </div>
          )}
          <a
            href="/admin"
            className="control no-print"
            aria-label="Кабинет сотрудника"
            title="Кабинет сотрудника"
          >
            <UserIcon className="size-4" />
            <span className="hidden sm:inline">Кабинет сотрудника</span>
          </a>
        </div>
      </div>
    </header>
  );
}
