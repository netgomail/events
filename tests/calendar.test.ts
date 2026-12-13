import assert from "node:assert/strict";
import test from "node:test";
import { monthGrid, shiftMonth } from "../lib/calendar";
import { parseFilters } from "../lib/filters";
import { dayKey, fromLocalParts } from "../lib/time";

test("Календарь начинается с понедельника и включает 29 февраля", () => {
  const grid = monthGrid("2024-02");
  assert.equal(grid[0], "2024-01-29");
  assert.equal(grid.at(-1), "2024-03-03");
  assert.ok(grid.includes("2024-02-29"));
  assert.equal(monthGrid("2026-03").length, 42);
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
});

test("День плана меняется в полночь по местному времени", () => {
  assert.equal(dayKey(new Date("2026-12-14T18:59:59Z")), "2026-12-14");
  assert.equal(dayKey(new Date("2026-12-14T19:00:00Z")), "2026-12-15");
  assert.equal(fromLocalParts("2026-12-31", "24:00").toISOString(), "2026-12-31T19:00:00.000Z");
});

test("Фильтры поддерживают организации и проверяют календарную дату", () => {
  const filters = parseFilters({ group: " Школа № 1 ", organ: "head,duma", from: "2026-12-14" });
  assert.equal(filters.group, "Школа № 1");
  assert.deepEqual(filters.organs, ["head", "duma"]);
  assert.equal(parseFilters({ from: "2026-02-29" }).from, undefined);
});
