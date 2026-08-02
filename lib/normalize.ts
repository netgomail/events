/**
 * Ключ дедупликации справочников. Старая система хранила ФИО и залы
 * свободным текстом, поэтому одно и то же встречается как «Першин А.В.»,
 * «Першин А. В.» и «першин а.в.».
 */
export function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[\s ]+/g, "")
    .replace(/[.,;:]+/g, "")
    .trim();
}

/** Схлопывает пробелы и переводы строк, срезает края. */
export function collapseWhitespace(value: string): string {
  return value.replace(/[\s ]+/g, " ").trim();
}

/**
 * Отделяет должность от ФИО: строки вида
 * «Заместитель главы Администрации города по социальным вопросам Перфильева К.С.»
 * → { position: "Заместитель главы …", shortName: "Перфильева К.С." }.
 *
 * Если фамилии с инициалами в конце нет («Дума города Губкинского»,
 * «Арбитражный суд»), возвращает null — такое пишется в chairText.
 */
export function splitPositionAndName(
  raw: string,
): { position: string | null; shortName: string; lastName: string } | null {
  const value = collapseWhitespace(raw);
  // Фамилия + инициалы в конце строки: «Перфильева К.С.» / «Перфильева К. С.»
  const match = value.match(
    /([А-ЯЁ][а-яё-]+)\s+([А-ЯЁ])\.\s?([А-ЯЁ])\.\s*$/u,
  );
  if (!match) return null;

  const [full, lastName, firstInitial, patronymicInitial] = match;
  const position = collapseWhitespace(value.slice(0, value.length - full.length));

  return {
    position: position.length > 0 ? position : null,
    shortName: `${lastName} ${firstInitial}.${patronymicInitial}.`,
    lastName,
  };
}

/** «--», «-», пустая строка — в старой выгрузке всё это значит «не заполнено». */
export function isBlankLegacyValue(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = collapseWhitespace(value);
  return trimmed === "" || /^-+$/.test(trimmed);
}
