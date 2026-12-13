import { db } from "./index";
import { organs, users, venues } from "./schema";
import { normalizeKey } from "../lib/normalize";
import { hashPassword } from "../lib/password";

/**
 * Типы органов с цветами из старой легенды (см. legacy/*.html):
 * заливка строки таблицы кодировала, кто проводит мероприятие.
 */
const ORGANS = [
  { code: "okrug", name: "Окружной орган", colorHex: "#ead6ff", sortOrder: 1 },
  { code: "duma", name: "Городская Дума", colorHex: "#ffff99", sortOrder: 2 },
  { code: "head", name: "Глава города", colorHex: "#99ccff", sortOrder: 3 },
  { code: "other", name: "Иные органы", colorHex: "#fefefe", sortOrder: 4 },
];

/** Три зала, встречающиеся во всех 498 записях старого плана. */
const VENUES = [
  { name: "малый конференц-зал (505) 5 этаж", room: "505", floor: 5, sortOrder: 1 },
  { name: "малый конференц-зал (507) 5 этаж", room: "507", floor: 5, sortOrder: 2 },
  { name: "большой конференц-зал (506) 5 этаж", room: "506", floor: 5, sortOrder: 3 },
];

async function main() {
  await db.transaction(async (tx) => {
    const firstRun = (await tx.$count(organs)) === 0;
    await tx
      .insert(organs)
      .values(ORGANS)
      .onConflictDoUpdate({
        target: organs.code,
        set: {
          name: organs.name,
          colorHex: organs.colorHex,
        },
      });

    // Повторный запуск контейнера не должен вернуть удалённые или переименованные залы.
    if (firstRun)
      await tx
        .insert(venues)
        .values(VENUES.map((v) => ({ ...v, normalizedName: normalizeKey(v.name) })))
        .onConflictDoNothing({ target: venues.normalizedName });
  });

  const login = process.env.ADMIN_INITIAL_LOGIN;
  const password = process.env.ADMIN_INITIAL_PASSWORD;

  if (login && password) {
    await db
      .insert(users)
      .values({
        login,
        passwordHash: await hashPassword(password),
        fullName: "Администратор",
        role: "admin",
        mustChangePassword: true,
      })
      .onConflictDoNothing({ target: users.login });
    console.log(`Учётная запись «${login}» готова (пароль сменить при первом входе).`);
  } else {
    console.log("ADMIN_INITIAL_LOGIN/PASSWORD не заданы — админ не создан.");
  }

  const [organCount, venueCount] = await Promise.all([db.$count(organs), db.$count(venues)]);
  console.log(`Справочники: органов ${organCount}, залов ${venueCount}.`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
