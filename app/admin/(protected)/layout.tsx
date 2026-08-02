import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Настоящая проверка доступа: middleware видит только наличие cookie,
 * а действительность сессии можно проверить лишь обращением к базе.
 *
 * Страницы /admin/login и /admin/change-password намеренно лежат вне этой
 * группы — иначе смена пароля и вход зациклились бы на редиректах.
 */
export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.mustChangePassword) redirect("/admin/change-password");

  return <AdminShell user={user}>{children}</AdminShell>;
}
