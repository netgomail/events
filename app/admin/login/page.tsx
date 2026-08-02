import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { getCurrentUser } from "@/lib/auth";
import type { RawSearchParams } from "@/lib/filters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Вход в администрирование" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  if (await getCurrentUser()) redirect("/admin");

  const params = await searchParams;
  const next = Array.isArray(params.next) ? params.next[0] : params.next;

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Image
            src="/gerb.gif"
            alt=""
            width={48}
            height={60}
            className="h-14 w-auto"
            unoptimized
          />
          <h1 className="text-lg font-semibold">Администрирование плана</h1>
          <p className="text-sm text-muted">
            Администрация города Губкинского
          </p>
        </div>

        <LoginForm next={next} />

        <Link
          href="/"
          className="mt-5 block text-center text-sm text-muted hover:text-accent"
        >
          ← К публичному плану мероприятий
        </Link>
      </div>
    </main>
  );
}
