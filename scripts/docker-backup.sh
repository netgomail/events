#!/bin/sh
# Дамп PostgreSQL из docker-compose стека + ротация старых копий.
#   ./scripts/docker-backup.sh        # хранить 30 дней
#   ./scripts/docker-backup.sh 90     # хранить 90 дней
#
# Автозапуск — cron на хосте, не внутри контейнера:
#   0 3 * * * cd /path/to/events && ./scripts/docker-backup.sh >> backups/backup.log 2>&1
#
# Восстановление:
#   gunzip -c backups/action_planner-ГГГГММДД-ЧЧММСС.sql.gz \
#     | docker compose exec -T db psql -U planner action_planner
set -e

KEEP_DAYS="${1:-30}"
cd "$(dirname "$0")/.."

# Имя пользователя и базы берём из .env, чтобы скрипт не разошёлся
# с compose, если их поменяют. Значения по умолчанию — как в .env.example.
if [ -f .env ]; then
  POSTGRES_USER=$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || true)
  POSTGRES_DB=$(grep -E '^POSTGRES_DB=' .env | cut -d= -f2- || true)
fi
POSTGRES_USER="${POSTGRES_USER:-planner}"
POSTGRES_DB="${POSTGRES_DB:-action_planner}"

mkdir -p backups

STAMP=$(date +%Y%m%d-%H%M%S)
FILE="backups/${POSTGRES_DB}-${STAMP}.sql.gz"

# Пишем во временный файл: если pg_dump упадёт на середине, в каталоге
# не останется усечённого архива, который выглядит как валидная копия.
TMP="${FILE}.part"
if ! docker compose exec -T db pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$TMP"; then
  rm -f "$TMP"
  echo "✖ Бэкап не создан: pg_dump завершился с ошибкой" >&2
  exit 1
fi
mv "$TMP" "$FILE"

echo "✔ Бэкап сохранён: $FILE ($(du -h "$FILE" | cut -f1))"

find backups -name "${POSTGRES_DB}-*.sql.gz" -mtime "+${KEEP_DAYS}" -delete
echo "✔ Копии старше ${KEEP_DAYS} дн. удалены"
