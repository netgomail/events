import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { people } from "@/db/schema";
import { splitPositionAndName } from "@/lib/normalize";
import { listActiveVenues, listOrgans, listParticipantGroups } from "@/lib/events-query";

export async function eventFormOptions(currentVenueId?: number | null) {
  const [organs, venues, names, groups] = await Promise.all([
    listOrgans(),
    listActiveVenues(currentVenueId),
    db
      .select({ name: people.shortName, position: people.position })
      .from(people)
      .where(eq(people.isActive, true))
      .orderBy(asc(people.shortName)),
    listParticipantGroups(),
  ]);

  return {
    organs,
    venues,
    people: names,
    groups: groups.filter((name) => !splitPositionAndName(name)),
  };
}
