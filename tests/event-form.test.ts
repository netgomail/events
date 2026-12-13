import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_EVENT, eventFormSchema } from "../lib/event-schema";

const event = {
  ...EMPTY_EVENT,
  chair: "Дума города",
  agenda: "Заседание комиссии",
  organId: "2",
  date: "2028-02-29",
  startTime: "10:00",
  venueId: "0",
  venueText: "Библиотека",
  attendees: [" Школа № 1 "],
};

test("Форма принимает своё место и участников, переданных браузером", () => {
  const data = eventFormSchema.parse(event);
  assert.equal(data.venueId, 0);
  assert.deepEqual(data.attendees, ["Школа № 1"]);
  assert.equal(eventFormSchema.safeParse({ ...event, venueText: "" }).success, false);
  assert.equal(eventFormSchema.safeParse({ ...event, venueId: "1", venueText: "" }).success, true);
});

test("Некорректная дата, конец до начала и неверный повтор не проходят", () => {
  for (const change of [
    { date: "2027-02-29" },
    { endTime: "09:00" },
    { repeatMode: "weekly", repeatUntil: "2027-02-29" },
    { repeatMode: "weekly", repeatUntil: "2028-01-01" },
  ])
    assert.equal(eventFormSchema.safeParse({ ...event, ...change }).success, false);
});
