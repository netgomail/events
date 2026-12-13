# Обновление работающего плана на Linux

Команды рассчитаны на существующий клон [netgomail/events](https://github.com/netgomail/events)
с веткой `main`, Docker Compose и локальным PostgreSQL в сервисе `db`.
Для обновления с `68d65cd` до версии с новым кабинетом `48f94f1` изменений
схемы БД нет. Пересобирается только `app`. Пока идёт сборка, прежняя версия
продолжает работать. При замене контейнера возможен короткий перерыв.

**Не заменяйте серверный `.env` файлом из примера и не выполняйте
`docker compose down -v`.** Эта команда удаляет том с базой. Существующие
пользователи, пароли и мероприятия хранятся в PostgreSQL. Вход в кабинет
останется по прежнему логину и паролю.

## 1. Найдите работающий проект

Замените адрес SSH и путь на свои. Команда `docker compose ls` покажет имя
проекта и путь к его файлу Compose.

```bash
ssh user@server
docker compose ls
cd /opt/events
git status --short --branch
git remote -v
git log -1 --oneline
docker compose ps -a
docker compose up --help | grep -- --wait
```

Убедитесь, что это прежний каталог проекта, ветка `main`, адрес `origin`
указывает на `netgomail/events`, а `app` и `db` работают. Завершённый
`migrate` с кодом 0 — штатное состояние. Если список пуст, проверьте имя
проекта и прежние параметры запуска, включая `-p`, `-f` и `--env-file`.
Сохраните эти параметры во всех командах. При другом имени проекта Compose
может подключить пустой том. Ниже предполагается стандартный запуск из
каталога с `docker-compose.yml` и `.env`, а также поддержка `--wait` и
`--wait-timeout`.

Если на сервере есть местные правки, особенно в настройках портов, прокси
или Docker Compose, сначала сохраните и согласуйте их с новой версией.
Не сбрасывайте их принудительно. Если каталога `.git` нет, это установка
из копии файлов. Команды Git ниже к ней неприменимы.

## 2. Получите изменения с GitHub и проверьте разницу

```bash
git fetch origin main
git log --oneline HEAD..origin/main
git diff --stat HEAD..origin/main
git diff HEAD..origin/main -- docker-compose.yml Dockerfile .env.example db/schema.ts db/migrations db/seed.ts
```

При ошибке доступа проверьте, есть ли у серверной учётной записи право
чтения репозитория. Продолжайте только после успешного `fetch`.
Если новых коммитов нет и уже запущена сборка из текущего коммита,
обновление не требуется.

Если изменились схема, миграции, переменные окружения или состав сервисов,
сначала изучите [порядок для других версий](#другие-версии).
В переходе с `68d65cd` изменился `db/seed.ts` — повторная инициализация
больше не возвращает удалённые залы. Запускать его для этого обновления
не требуется.

## 3. Сделайте копию и обновите приложение

Выполните блок целиком в Bash из каталога проекта. При ошибке он остановится.
Сохраните напечатанный путь к резервной копии. Для копии выбрана отдельная
папка в домашнем каталоге, вне каталога сборки. В ней находятся секреты
и данные пользователей. Храните её с ограниченным доступом.

```bash
(
  set -euo pipefail
  test -f .env
  test "$(git branch --show-current)" = main
  test -z "$(git status --porcelain)"
  git merge-base --is-ancestor HEAD origin/main
  docker compose config -q
  app_id=$(docker compose ps -q app)
  test -n "$app_id"
  test -n "$(docker compose ps -q db)"

  backup=$(mktemp -d "$HOME/events-update-XXXXXXXX")
  echo "Резервная копия $backup"
  git rev-parse HEAD > "$backup/revision"
  cp .env "$backup/.env"
  docker inspect -f '{{.Config.Image}}' "$app_id" > "$backup/app-tag"
  docker image tag "$(docker inspect -f '{{.Image}}' "$app_id")" "events-rollback:$(basename "$backup")"

  docker compose exec -T db sh -ec 'pg_dump -Fc -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$backup/db.dump.part"
  docker compose exec -T db pg_restore --file=/dev/null < "$backup/db.dump.part"
  mv "$backup/db.dump.part" "$backup/db.dump"

  if ! git diff --quiet HEAD origin/main -- docker-compose.yml Dockerfile .env.example db/schema.ts db/migrations; then
    echo "Обновление остановлено. Проверьте изменения по разделу «Другие версии»."
    exit 1
  fi
  git merge --ff-only origin/main
  docker compose config -q
  docker compose build app
  docker compose up -d --no-deps --no-build --pull never --wait --wait-timeout 120 app
  git log -1 --oneline
  docker compose ps
)
```

`git fetch` и `git merge --ff-only` выполняют обновление в два шага,
чтобы до применения увидеть изменения. Если ветки разошлись, слияние
остановится. Проверка дампа читает архив без записи в рабочую БД.
Файл с расширением `.part` не используйте для восстановления.

Если блок остановился до сборки, проверьте условия из шагов 1 и 2.
При ошибке сборки прежний контейнер продолжает работать. После устранения
причины повторите команды начиная с `docker compose build app`.
Один лишь `docker compose restart` не подхватит новый код.

## 4. Проверьте результат

```bash
docker compose ps -a
docker compose logs --tail=80 app
docker compose port app 3000
curl -fsS http://127.0.0.1:3000/api/health
```

Если внешний порт другой, подставьте порт из `docker compose port`.
Ожидаемый ответ — `{"status":"ok","db":"ok"}`. Откройте сайт по обычному
адресу организации, проверьте знакомое мероприятие в архиве и войдите
в кабинет под прежней учётной записью. Проверьте разделы «Сотрудники»
и «Залы». Если план неожиданно пуст, остановите ввод данных и проверьте
имя проекта, подключённый том и `DATABASE_URL`.

## Откат приложения без изменения базы

Если после замены контейнера приложение не работает, сначала посмотрите
логи. Для обновления из шага 3 можно вернуть сохранённый образ без новой
сборки. Укажите фактический путь, напечатанный перед обновлением.
Этот способ подходит при неизменных схеме БД, окружении и конфигурации Compose.

```bash
(
  set -euo pipefail
  backup="$HOME/events-update-XXXXXXXX"
  test -s "$backup/revision"
  test -s "$backup/app-tag"
  test -z "$(git status --porcelain)"
  docker image tag "events-rollback:$(basename "$backup")" "$(cat "$backup/app-tag")"
  git switch --detach "$(cat "$backup/revision")"
  docker compose up -d --no-deps --no-build --pull never --force-recreate --wait --wait-timeout 120 app
  docker compose ps
)
```

Повторите шаг 4. Рабочее дерево останется на прежнем коммите. Для следующего
обновления после исправления ошибки вернитесь на ветку командой `git switch main`.
Перед повторной попыткой учтите, что запущенный образ пока соответствует
коммиту из `revision`. Сохраните первую резервную копию и её тег до проверки
исправленной версии.

## Другие версии

Если меняются только миграции приложения при той же версии PostgreSQL,
сначала согласуйте перерыв в работе и проверьте миграции на копии базы.
На время обновления отключите запись в базу. Выполните шаг 3. При изменении
файлов миграций блок сохранит резервную копию и остановится до `git merge`.
Убедитесь, что создан `db.dump` и причина остановки именно в изменениях
миграций. Если менялись настройки Compose, Dockerfile или переменные
окружения, отдельно согласуйте их с серверной конфигурацией.
Для перехода только с миграциями выполните блок целиком.

```bash
(
  set -euo pipefail
  git merge --ff-only origin/main
  docker compose config -q
  mkdir -p legacy
  docker compose build app migrate
  docker compose stop app
  docker compose run --rm --no-deps migrate
  docker compose up -d --no-deps --no-build --pull never --wait --wait-timeout 120 app
)
```

Каталог `legacy/` нужен для `COPY legacy` в Dockerfile. Повторный импорт
старых мероприятий не требуется. Сервис `migrate` запускает миграции Drizzle
и заполнение справочников. Запускайте `app` только при коде выхода 0,
затем повторите шаг 4.

Если миграция завершилась с ошибкой, проверьте её вывод и состояние схемы.
Старый образ можно запускать только с совместимой схемой. При необходимости
восстановите архив в **отдельную пустую базу** и проверьте данные до переключения.
В дампе нет изменений, сделанных после его создания. При смене основной версии
PostgreSQL, проекта Compose, томов или прокси нужен отдельный план переноса.

Справка по командам — [Docker Compose up](https://docs.docker.com/reference/cli/docker/compose/up/),
[Docker Compose run](https://docs.docker.com/reference/cli/docker/compose/run/),
[pg_dump](https://www.postgresql.org/docs/18/app-pgdump.html) и
[pg_restore](https://www.postgresql.org/docs/18/app-pgrestore.html).
