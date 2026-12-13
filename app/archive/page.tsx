import type { Metadata } from "next";
import { EventPlan } from "@/components/event-plan";
import type { RawSearchParams } from "@/lib/filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Прошедшие мероприятия" };

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return <EventPlan params={await searchParams} archive />;
}
