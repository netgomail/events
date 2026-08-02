import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

/* ------------------------------------------------------------------ */
/* Справочники                                                         */
/* ------------------------------------------------------------------ */

/**
 * Тип органа, проводящего мероприятие. В старой системе это была только
 * заливка строки таблицы (#ead6ff / #ffff99 / #99ccff / #fefefe), цвет
 * хранится здесь, чтобы легенду можно было править без релиза.
 */
export const organs = pgTable("organs", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  colorHex: text("color_hex").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const people = pgTable(
  "people",
  {
    id: serial("id").primaryKey(),
    lastName: text("last_name").notNull(),
    firstName: text("first_name"),
    patronymic: text("patronymic"),
    /** «Першин А.В.» — как мероприятие подписано в плане. */
    shortName: text("short_name").notNull(),
    /** Ключ дедупликации: shortName без пробелов, ё→е, в нижнем регистре. */
    normalizedName: text("normalized_name").notNull(),
    position: text("position"),
    phone: text("phone"),
    email: text("email"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("people_normalized_name_idx").on(t.normalizedName),
    index("people_short_name_idx").on(t.shortName),
  ],
);

export const venues = pgTable(
  "venues",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    room: text("room"),
    floor: integer("floor"),
    capacity: integer("capacity"),
    normalizedName: text("normalized_name").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("venues_normalized_name_idx").on(t.normalizedName)],
);

/* ------------------------------------------------------------------ */
/* Пользователи и сессии                                               */
/* ------------------------------------------------------------------ */

export const userRole = pgEnum("user_role", ["admin", "editor"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  login: text("login").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  role: userRole("role").notNull().default("editor"),
  isActive: boolean("is_active").notNull().default(true),
  /** Первый вход под сид-учёткой обязывает сменить пароль. */
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

/* ------------------------------------------------------------------ */
/* Мероприятия                                                         */
/* ------------------------------------------------------------------ */

export const eventStatus = pgEnum("event_status", [
  "draft",
  "published",
  "cancelled",
]);

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    organId: integer("organ_id")
      .notNull()
      .references(() => organs.id),

    /** Проводящий-человек, либо chairText для «Дума города», «Арбитражный суд». */
    chairPersonId: integer("chair_person_id").references(() => people.id),
    chairText: text("chair_text"),

    agenda: text("agenda").notNull(),

    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    /** NULL — формат «в 14:15»; заполнено — «с 10:00 по 12:00». */
    endsAt: timestamp("ends_at", { withTimezone: true }),

    venueId: integer("venue_id").references(() => venues.id),
    venueText: text("venue_text"),

    responsiblePersonId: integer("responsible_person_id").references(
      () => people.id,
    ),
    responsibleText: text("responsible_text"),

    mediaCoverage: boolean("media_coverage").notNull().default(false),
    techSupport: boolean("tech_support").notNull().default(false),

    status: eventStatus("status").notNull().default("draft"),
    notes: text("notes"),

    /** Общий идентификатор серии повторяющихся мероприятий. */
    recurrenceGroupId: uuid("recurrence_group_id"),

    /** sha256 исходной строки старой выгрузки — делает импорт идемпотентным. */
    legacyHash: text("legacy_hash").unique(),

    createdBy: integer("created_by").references(() => users.id),
    updatedBy: integer("updated_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("events_starts_at_idx").on(t.startsAt),
    index("events_status_starts_at_idx").on(t.status, t.startsAt),
    index("events_venue_starts_at_idx").on(t.venueId, t.startsAt),
    index("events_recurrence_group_idx").on(t.recurrenceGroupId),
    index("events_agenda_fts_idx").using(
      "gin",
      sql`to_tsvector('russian', ${t.agenda})`,
    ),
  ],
);

/**
 * Присутствующие: либо человек из справочника, либо свободная строка
 * («Представители ТЭК», «муниципальные служащие»).
 */
export const eventAttendees = pgTable(
  "event_attendees",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    personId: integer("person_id").references(() => people.id),
    textValue: text("text_value"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("event_attendees_event_id_idx").on(t.eventId)],
);

export const auditAction = pgEnum("audit_action", [
  "create",
  "update",
  "delete",
]);

export const auditLog = pgTable(
  "audit_log",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id),
    entity: text("entity").notNull(),
    entityId: integer("entity_id"),
    action: auditAction("action").notNull(),
    diff: jsonb("diff"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("audit_log_entity_idx").on(t.entity, t.entityId)],
);

/* ------------------------------------------------------------------ */
/* Связи                                                               */
/* ------------------------------------------------------------------ */

export const eventsRelations = relations(events, ({ one, many }) => ({
  organ: one(organs, { fields: [events.organId], references: [organs.id] }),
  chairPerson: one(people, {
    fields: [events.chairPersonId],
    references: [people.id],
    relationName: "chairPerson",
  }),
  responsiblePerson: one(people, {
    fields: [events.responsiblePersonId],
    references: [people.id],
    relationName: "responsiblePerson",
  }),
  venue: one(venues, { fields: [events.venueId], references: [venues.id] }),
  attendees: many(eventAttendees),
}));

export const eventAttendeesRelations = relations(eventAttendees, ({ one }) => ({
  event: one(events, {
    fields: [eventAttendees.eventId],
    references: [events.id],
  }),
  person: one(people, {
    fields: [eventAttendees.personId],
    references: [people.id],
  }),
}));

export const organsRelations = relations(organs, ({ many }) => ({
  events: many(events),
}));

export const venuesRelations = relations(venues, ({ many }) => ({
  events: many(events),
}));

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export type Organ = typeof organs.$inferSelect;
export type Person = typeof people.$inferSelect;
export type Venue = typeof venues.$inferSelect;
export type Event = typeof events.$inferSelect;
export type EventAttendee = typeof eventAttendees.$inferSelect;
export type User = typeof users.$inferSelect;
