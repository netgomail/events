import Link from "next/link";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">Мероприятия</h1>
      <p className="text-sm text-muted">
        Список мероприятий и форма добавления — следующий шаг.
      </p>
      <Link href="/" className="text-sm text-accent hover:underline">
        Открыть публичный план
      </Link>
    </div>
  );
}
