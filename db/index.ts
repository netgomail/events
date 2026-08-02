import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL не задан — проверьте .env.local или окружение контейнера");
}

/**
 * В dev режиме Next.js перезагружает модули на каждое изменение, поэтому
 * пул держим на globalThis, иначе быстро упираемся в лимит соединений Postgres.
 */
const globalForDb = globalThis as unknown as {
  pgClient?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.pgClient ??
  postgres(connectionString, {
    max: 10,
    // Даты храним и отдаём в UTC, форматируем уже в Asia/Yekaterinburg.
    types: {},
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgClient = client;
}

export const db = drizzle(client, { schema });
export { schema };
