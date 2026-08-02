# Безопасность — План организационных мероприятий

> Последнее обновление: 2026-08-03

Публичная часть доступна без входа и показывает только опубликованные
мероприятия. Под защитой находится `/admin` — там заводят и правят план.

---

## Что реализовано

| Слой | Механизм | Файл |
|---|---|---|
| Пароли | scrypt (N=65536, r=8, p=1), сравнение через `timingSafeEqual` | `lib/password.ts` |
| Сессии | В cookie случайные 32 байта, в базе только их sha256 — утечка дампа не даёт войти | `lib/auth.ts` |
| Cookie | `httpOnly`, `sameSite=lax`, `secure` в проде, ограниченный TTL | `lib/auth.ts` |
| Защита маршрутов | `proxy.ts` отсекает запросы без cookie; настоящая проверка сессии — в layout | `proxy.ts`, `app/admin/(protected)/layout.tsx` |
| Перебор паролей | 10 попыток за 5 минут на связку ip+логин | `lib/rate-limit.ts` |
| Перечисление учёток | Ответ одинаков для несуществующего логина и неверного пароля | `app/admin/actions.ts` |
| SQL-инъекции | Drizzle ORM — параметризованные запросы; поисковый `sql` тоже с привязкой параметров | `lib/events-query.ts` |
| Валидация входных данных | Zod-схемы в Server Actions | `lib/event-schema.ts`, `app/admin/actions.ts` |
| CSRF | Next сверяет `Origin` с `Host` на каждый вызов Server Action и отклоняет расхождение | встроено во фреймворк |
| XSS | React экранирует весь текст; `dangerouslySetInnerHTML` в проекте не используется | — |
| Видимость черновиков | Публичные страницы выбирают только `status = 'published'` | `lib/events-query.ts` |
| Секреты | `.env*` под `.gitignore`, в репозитории только `.env.example` с заглушками | `.gitignore` |
| Первый вход | `must_change_password` заставляет сменить временный пароль | `db/seed.ts` |
| CSP | `script-src` с одноразовым nonce и `strict-dynamic`; внешние скрипты, `object`, встраивание во фрейм и чужой `form-action` запрещены | `proxy.ts` |
| Заголовки | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; версия Next скрыта | `next.config.ts` |
| Отменённые мероприятия | Ссылка продолжает открываться и показывает «Мероприятие отменено»; черновики наружу не отдаются | `app/events/[id]/page.tsx` |

---

## Принятые риски

| Пакет | Уровень | Почему принято |
|---|---|---|
| `postcss` | high | Вшит внутрь `next` (сборка CSS), отдельно не обновляется — приедет с апстримом |
| `sharp` | high | Вшит внутрь `next` (Image Optimization API), тянется его `package.json` |

Обе записи проходят через `next`, у которого **своей** advisory нет: в выводе
`npm audit` его `via` содержит только имена пакетов. Проверка в CI построена
именно на этом — если у `next` появится собственная уязвимость, `via` станет
объектом advisory, и сборка упадёт.

Проверить вручную: `npm run audit`.

---

## Не реализовано

Перечислено честно, чтобы не создавать ложного ощущения защищённости.

| Мера | Почему пока нет |
|---|---|
| Ограничение попыток входа при нескольких репликах | Счётчик живёт в памяти процесса и обнуляется при перезапуске контейнера. Для одного контейнера этого достаточно, при масштабировании нужен Redis |
| `style-src` без nonce | Цвета органов задаются атрибутом `style`, а nonce на атрибуты не действует. Осталось `'unsafe-inline'` для стилей; скрипты при этом под nonce, а своего HTML приложение нигде не вставляет |
| HSTS | Включается переменной `ENABLE_HSTS=1`, по умолчанию выключен: во внутренней сети приложение часто работает по http, а браузер запоминает HSTS надолго |
| Журнал неудачных входов | Пишутся только успешные действия администратора (`audit_log`) |
| Двухфакторная аутентификация | Не требовалась заказчиком |

---

## Резервное копирование

```bash
npm run db:backup          # дамп + ротация, хранить 30 дней
npm run db:backup -- 90    # хранить 90 дней
```

Копии складываются в `backups/` (каталог под `.gitignore`) с именем
`action_planner-ГГГГММДД-ЧЧММСС.sql.gz`. Дамп пишется во временный файл и
переименовывается только после успеха — оборванный `pg_dump` не оставит
усечённый архив, выглядящий как рабочая копия.

Автозапуск — cron **на хосте**, не внутри контейнера:

```
0 3 * * * cd /path/to/events && ./scripts/docker-backup.sh >> backups/backup.log 2>&1
```

Восстановление:

```bash
gunzip -c backups/action_planner-20260803-003606.sql.gz \
  | docker compose exec -T db psql -U planner action_planner
```

Резервная копия, которую ни разу не восстанавливали, — это не резервная
копия. Проверять раз в квартал на отдельной базе:

```bash
docker compose exec -T db psql -U planner -d postgres -c "create database restore_test;"
gunzip -c backups/<файл>.sql.gz | docker compose exec -T db psql -U planner restore_test
docker compose exec -T db psql -U planner -d restore_test -c "select count(*) from events;"
docker compose exec -T db psql -U planner -d postgres -c "drop database restore_test;"
```

---

## Если утёк пароль администратора

1. Сменить через `/admin/change-password`, если доступ ещё есть.
2. Иначе — задать новый хэш напрямую и оборвать сессии:

```sql
delete from sessions;                    -- разлогинит всех
update users set must_change_password = true where login = 'admin';
```

Хэш пароля генерируется `hashPassword()` из `lib/password.ts`; подставлять
в `password_hash` готовую строку вида `scrypt$65536$8$1$...`.
