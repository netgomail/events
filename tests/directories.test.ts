import test from "node:test";
import assert from "node:assert/strict";
import { personSchema, venueSchema } from "../lib/directory-schema";

test("Нормализует имя для проверки дубликатов, не теряет должность и контакты", () => {
  const form = {
    shortName: "Фёдоров   А. В.",
    position: " Начальник отдела ",
    phone: "123",
    email: "a@example.ru",
  };
  const person = personSchema.parse(form);
  assert.equal(person.normalizedName, "федоровав");
  assert.equal(person.position, "Начальник отдела");
  assert.equal(person.email, form.email);
  assert.equal(personSchema.safeParse({ ...form, shortName: "Иванов" }).success, false);
  assert.equal(personSchema.safeParse({ ...form, email: "ошибка" }).success, false);
});

test("Нулевой этаж отличим от пустого. Вместимость должна быть положительной и целой", () => {
  const form = { name: "  Зал   совещаний  ", room: "", floor: "0", capacity: "" };
  const venue = venueSchema.parse(form);
  assert.equal(venue.name, "Зал совещаний");
  assert.equal(venue.floor, 0);
  assert.equal(venue.capacity, null);
  for (const capacity of ["-1", "0", "10.5", "абв"]) {
    assert.equal(venueSchema.safeParse({ ...form, capacity }).success, false);
  }
});
