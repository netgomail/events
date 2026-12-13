import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestionsFor } from "../lib/suggestions";

const names = [
  { name: "Белов С.П.", position: "Директор департамента" },
  { name: "Фёдоров А.В.", position: "Начальник отдела" },
  { name: "Дирекция парков" },
];

test("Пустая строка не открывает справочник, в списке не более восьми совпадений", () => {
  assert.deepEqual(suggestionsFor(names, "  "), []);
  const options = Array.from({ length: 90 }, (_, i) => ({ name: "Отдел " + i }));
  assert.equal(suggestionsFor(options, "от").length, 8);
});

test("Подбор по фамилии, инициалам и должности с приоритетом начала названия", () => {
  assert.deepEqual(suggestionsFor(names, "ФЕДОРОВ А. В."), [names[1]]);
  assert.deepEqual(suggestionsFor(names, "отдел"), [names[1]]);
  assert.deepEqual(suggestionsFor(names, "дирек"), [names[2], names[0]]);
  assert.deepEqual(suggestionsFor(names, "Дума города"), []);
});
