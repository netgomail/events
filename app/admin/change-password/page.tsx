import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/admin/change-password-form";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Смена пароля" };

export default async function ChangePasswordPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-lg font-semibold">Смена пароля</h1>
        <p className="mb-5 text-sm text-muted">
          {user.mustChangePassword
            ? "Учётная запись создана с временным паролем — задайте постоянный."
            : "Задайте новый пароль. Все текущие сессии будут завершены."}
        </p>
        <ChangePasswordForm next={(await searchParams).next} />
      </div>
    </main>
  );
}
