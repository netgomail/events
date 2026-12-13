import { EventPlan } from "@/components/event-plan";
import type { RawSearchParams } from "@/lib/filters";

export const dynamic = "force-dynamic";

export default async function CurrentEventsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return <EventPlan params={await searchParams} />;
}
