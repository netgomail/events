import { z } from "zod";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = z.iso.date("Укажите корректную дату");

/**
 * Одна схема на клиент (react-hook-form) и на сервер (Server Action).
 * Проверки повторять в двух местах нельзя: разъедутся.
 */
export const eventFormSchema = z
  .object({
    organId: z.coerce.number().int().positive("Укажите, кто проводит"),

    /**
     * Одно поле и для человека, и для органа: «Начальник УДИК Худышева О.М.»
     * распознаётся как сотрудник, «Дума города Губкинского» — как орган.
     * Так же устроен импорт, поэтому старые и новые записи однородны.
     */
    chair: z.string().trim().min(2, "Укажите, кто проводит мероприятие").max(300),

    agenda: z.string().trim().min(3, "Заполните повестку").max(4000),

    date: DATE,
    startTime: z.string().regex(TIME, "Укажите время начала"),
    endTime: z.union([z.string().regex(TIME), z.literal("")]).default(""),

    venueId: z.coerce.number().int().nonnegative().default(0),
    venueText: z.string().trim().max(300).default(""),

    responsible: z.string().trim().max(300).default(""),

    attendees: z.array(z.string().trim().max(300)).default([]),

    mediaCoverage: z.boolean().default(false),
    techSupport: z.boolean().default(false),

    status: z.enum(["draft", "published", "cancelled"]).default("draft"),
    notes: z.string().trim().max(2000).default(""),

    /** Повторы: КДНиЗП и Административная комиссия идут раз в две недели весь год. */
    repeatMode: z.enum(["none", "weekly"]).default("none"),
    repeatInterval: z.coerce
      .number()
      .int()
      .min(1, "Минимум одна неделя")
      .max(12, "Максимум 12 недель")
      .default(2),
    repeatUntil: z.union([DATE, z.literal("")]).default(""),
  })
  .refine((data) => !data.endTime || data.endTime > data.startTime, {
    message: "Время окончания должно быть позже начала",
    path: ["endTime"],
  })
  .refine((data) => data.venueId > 0 || data.venueText.length > 0, {
    message: "Укажите зал или своё место проведения",
    path: ["venueId"],
  })
  .refine((data) => data.repeatMode === "none" || data.repeatUntil.length > 0, {
    message: "Укажите, по какую дату повторять",
    path: ["repeatUntil"],
  })
  .refine(
    (data) => data.repeatMode === "none" || !data.repeatUntil || data.repeatUntil > data.date,
    {
      message: "Дата окончания повторов должна быть позже даты мероприятия",
      path: ["repeatUntil"],
    },
  );

export type EventFormValues = z.input<typeof eventFormSchema>;
export type EventFormData = z.output<typeof eventFormSchema>;

export const EMPTY_EVENT: EventFormValues = {
  organId: 0,
  chair: "",
  agenda: "",
  date: "",
  startTime: "",
  endTime: "",
  venueId: 0,
  venueText: "",
  responsible: "",
  attendees: [],
  mediaCoverage: false,
  techSupport: false,
  status: "draft",
  notes: "",
  repeatMode: "none",
  repeatInterval: 2,
  repeatUntil: "",
};
