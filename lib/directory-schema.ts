import { z } from "zod";
import { collapseWhitespace, normalizeKey, splitPositionAndName } from "./normalize";

const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null);

export const personSchema = z
  .object({
    shortName: z
      .string()
      .max(300, "Сократите имя до 300 символов")
      .transform((value, ctx) => {
        const name = splitPositionAndName(value);
        if (!name || name.position) {
          ctx.addIssue({
            code: "custom",
            message: "Укажите фамилию с инициалами, например «Петров А.В.»",
          });
          return z.NEVER;
        }
        return name;
      }),
    position: optionalText,
    phone: optionalText,
    email: z
      .union([z.email(), z.literal("")], { error: "Проверьте электронную почту" })
      .transform((value) => value || null),
  })
  .transform(({ shortName: parsed, ...fields }) => ({
    ...fields,
    lastName: parsed.lastName,
    shortName: parsed.shortName,
    normalizedName: normalizeKey(parsed.shortName),
  }));

const optionalInteger = (positive: boolean, message: string) =>
  z
    .string()
    .trim()
    .refine(
      (value) =>
        !value ||
        (/^-?\d+$/.test(value) &&
          Math.abs(Number(value)) <= 2147483647 &&
          (!positive || Number(value) > 0)),
      message,
    )
    .transform((value) => (value === "" ? null : Number(value)));

export const venueSchema = z
  .object({
    name: z
      .string()
      .transform(collapseWhitespace)
      .refine((name) => name.length <= 300, "Сократите название до 300 символов")
      .refine((name) => name.length >= 3 && !!normalizeKey(name), "Укажите название зала"),
    room: optionalText,
    floor: optionalInteger(false, "Этаж должен быть целым числом"),
    capacity: optionalInteger(true, "Вместимость должна быть целым числом больше нуля"),
  })
  .transform((fields) => ({ ...fields, normalizedName: normalizeKey(fields.name) }));
