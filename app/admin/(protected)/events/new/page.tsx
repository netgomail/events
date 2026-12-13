import type { Metadata } from "next";
import Link from "next/link";
import { EventForm } from "@/components/admin/event-form";
import { eventFormOptions } from "@/lib/event-form-options";
import { EMPTY_EVENT } from "@/lib/event-schema";
import { dayKey } from "@/lib/time";

export const metadata: Metadata = { title: "Новое мероприятие" };

export default async function NewEventPage() {
  const options = await eventFormOptions();
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link href="/admin" className="text-sm text-muted hover:text-accent">
          ← К списку мероприятий
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Новое мероприятие</h1>
      </div>
      <EventForm {...options} defaultValues={{ ...EMPTY_EVENT, date: dayKey(new Date()) }} />
    </div>
  );
}
