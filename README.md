# EventRadar

Monorepo starter for the EventRadar student-events MVP.

## Repository layout

```text
backend/
  cmd/api/main.go                 # app wiring, routes, CORS, server lifecycle
  internal/handlers/              # HTTP handlers, separated by feature
  internal/models/                 # API/domain data structures
  internal/storage/                # SQLite schema and demo seed data
frontend/
  src/api/client.ts                # typed REST client
  src/components/EventList.tsx     # demo event catalog
```

## Run the API

```sh
cd backend
go mod tidy
go run ./cmd/api
```

Or launch the API in Docker from the repository root:

```sh
docker compose up --build
```

The API listens at `http://localhost:8080`. SQLite creates `eventradar.db` in the current directory and seeds three demo events on first run.

## API endpoints

Усі відповіді API мають `Content-Type: application/json`. Дати передаються у форматі RFC3339 у UTC або з часовим поясом. Усі POST-запити приймають JSON не більше 1 МіБ; невідомі поля та кілька JSON-об'єктів в одному запиті відхиляються.

```text
GET  /api/health
GET  /api/events?category=Хакатон
GET  /api/events/{id}
POST /api/events
GET  /api/events/{id}/companions
POST /api/events/{id}/companions
```

### Перевірка API

`GET /api/health` перевіряє з'єднання з базою даних. Успішна відповідь — `200 OK`:

```json
{"status":"ok"}
```

Якщо база недоступна, API повертає `503 Service Unavailable` з JSON-полем `error`.

### Події

`GET /api/events` повертає масив подій, відсортований за `startsAt` за зростанням. Необов'язковий параметр `category` шукає категорію без урахування регістру. Якщо результатів немає, повертається порожній масив `[]`.

`GET /api/events/{id}` повертає одну подію. Некоректний ID дає `400 Bad Request`, відсутня подія — `404 Not Found`.

`POST /api/events` створює подію і повертає її з ID та часом створення зі статусом `201 Created`.

Приклад запиту:

```json
{
  "title": "Frontend Meetup",
  "description": "Неформальна зустріч студентів-фронтендерів",
  "category": "Зустріч",
  "location": "ДУІКТ, корпус 1",
  "startsAt": "2026-12-10T16:00:00Z",
  "organizer": "Student Tech Hub"
}
```

Обов'язкові поля: `title`, `category`, `location`, `startsAt`, `organizer`. `description` необов'язкове. Максимальна довжина: назва — 160 символів, опис — 5000, категорія — 80, місце та організатор — 160.

Приклад відповіді створення:

```json
{
  "id": 4,
  "title": "Frontend Meetup",
  "description": "Неформальна зустріч студентів-фронтендерів",
  "category": "Зустріч",
  "location": "ДУІКТ, корпус 1",
  "startsAt": "2026-12-10T16:00:00Z",
  "organizer": "Student Tech Hub",
  "createdAt": "2026-12-02T12:00:00Z"
}
```

### Заявки на пошук компанії

`GET /api/events/{id}/companions` повертає масив заявок події, від найновішої до найстарішої. Для невідомої події повертається `404 Not Found`.

`POST /api/events/{id}/companions` створює заявку і повертає її зі статусом `201 Created`.

Приклад запиту:

```json
{
  "name": "Олег",
  "telegram": "@oleh_dev",
  "role": "Шукаю команду",
  "comment": "Можу допомогти з бекендом на Go"
}
```

Обов'язкові поля: `name`, `telegram`, `role`; `comment` необов'язкове. Максимальна довжина: ім'я — 80 символів, Telegram-тег — 64, роль — 120, коментар — 1000.

Приклад відповіді:

```json
{
  "id": 2,
  "eventId": 1,
  "name": "Олег",
  "telegram": "@oleh_dev",
  "role": "Шукаю команду",
  "comment": "Можу допомогти з бекендом на Go",
  "createdAt": "2026-12-02T12:00:00Z"
}
```

### Формат помилок

Помилки повертаються як JSON з єдиним полем `error`. Основні статуси: `400` — некоректний JSON, ID або обов'язкові дані; `404` — подія не знайдена; `500` — внутрішня помилка; `503` — база даних недоступна.

```json
{"error":"title, category, location, startsAt and organizer are required"}
```

## Конфігурація API

| Змінна | Значення за замовчуванням | Призначення |
| --- | --- | --- |
| `API_ADDR` | `:8080` | Адреса та порт HTTP-сервера |
| `DATABASE_DSN` | `file:eventradar.db?_pragma=journal_mode(WAL)&_pragma=foreign_keys(1)` | DSN SQLite |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Дозволені origin через кому |

## Frontend

The Vite + React + TypeScript shell and Tailwind Vite configuration are included. Install dependencies and start it:

```sh
cd frontend
npm install
```

The API client and demo event list are already wired in `src/main.tsx`. Copy `.env.example` to `.env.local` only if you want to override the API URL. Start with:

```sh
npm run dev
```

Vite runs at `http://localhost:5173`; the API allows this origin in CORS.

## Suggested split for four contributors

1. **Events backend:** `internal/models/models.go`, `internal/handlers/events.go`; event validation, category filtering, later pagination.
2. **Companions backend:** `internal/handlers/companions.go`; join requests, profile checks, later team matching.
3. **Frontend:** `frontend/src/api/client.ts`, `frontend/src/components/`; catalog, filters, event details and responsive UI.
4. **Platform/integration:** `cmd/api/main.go`, `internal/storage/`, API contract, seed data, documentation and integration coordination.

Agree on the API JSON fields before parallel changes. Keep feature work in separate branches and merge through pull requests.

## Розширена архітектура бекенду

Бекенд розвивається як **модульний моноліт**: один процес Go та SQLite для MVP, але кожен продуктовий домен має власний пакет і контракт. Це дозволяє чотирьом учасникам працювати паралельно, не створюючи складність раннього розділення на мікросервіси.

```text
backend/
  cmd/api/                       запуск, маршрути, middleware, graceful shutdown
  internal/platform/
    auth/                        PBKDF2, JWT HS256, claims та перевірка ролей
    audit/                       запис значущих дій у журнал
    httpx/                       JSON-відповіді, валідація тіла запиту
  internal/modules/
    accounts/                    реєстрація, вхід, профіль та bootstrap admin
    events/                      пошук і сторінкова видача каталогу
    community/                   обране, RSVP, статистика участі
    notifications/               персональна скринька сповіщень
  internal/handlers/              сумісні початкові маршрути подій і компаній
  internal/storage/               SQLite, індекси, міграція та seed
```

### Поділ задач для чотирьох людей

1. **Каталог та події:** `internal/modules/events/`, `internal/handlers/events.go`; пошук, фільтри, сортування, валідація подій.
2. **Облікові записи та безпека:** `internal/modules/accounts/`, `internal/platform/auth/`; реєстрація, вхід, ролі, керування секретами.
3. **Спільнота:** `internal/modules/community/`, `internal/handlers/companions.go`; пошук компанії, обране, RSVP і статистика.
4. **Платформа та інтеграція:** `internal/modules/notifications/`, `internal/platform/`, `internal/storage/`, `cmd/api/`; схема БД, сповіщення, журнал аудиту, API-контракти й збирання модулів.

`cmd/api` є точкою інтеграції. Домени не повинні імпортувати код один одного напряму: спільні моделі лежать у `internal/models`, а кросдоменні події проходять через БД або визначені інтерфейси. Для паралельної роботи домовтеся про JSON-контракти до початку гілок.

### Додаткові можливості API

| Маршрут | Призначення |
| --- | --- |
| `GET /api/v1/events?q=&category=&location=&from=&to=&page=1&pageSize=12` | пошук і пагінація каталогу; повертає `items`, `page`, `pageSize`, `total`, `totalPages` |
| `POST /api/events` | створення події; потрібен Bearer token ролі `organizer` або `admin` |
| `POST /api/auth/register` | створити студентський обліковий запис; ім'я, email, пароль від 10 символів |
| `POST /api/auth/login` | отримати токен доступу та профіль |
| `GET /api/me` | профіль поточного користувача; потрібен Bearer token |
| `GET /api/me/favorites` | список збережених подій |
| `PUT/DELETE /api/me/favorites/{eventID}` | додати подію в обране або прибрати її |
| `PUT/DELETE /api/me/events/{eventID}/registration` | зберегти статус `going` / `interested` або скасувати участь |
| `GET /api/me/events` | події, на які користувач записався |
| `GET /api/events/{id}/stats` | кількість учасників за статусами |
| `GET /api/me/notifications` | останні сповіщення та кількість непрочитаних |
| `PUT /api/me/notifications/{notificationID}/read` | позначити своє сповіщення прочитаним |
| `GET /api/admin/audit` | останні записи аудиту; доступ лише ролі `admin` |
| `GET /api/admin/users` | список облікових записів для адміністратора |
| `PUT /api/admin/users/{userID}/role` | призначити роль `student` або `organizer` |

Для захищених маршрутів передавай `Authorization: Bearer <accessToken>`. JWT підписується HS256, пароль зберігається як PBKDF2-HMAC-SHA256 з випадковою сіллю. Реєстрація завжди створює роль `student`; адміністратора можна початково створити через `BOOTSTRAP_ADMIN_EMAIL` і `BOOTSTRAP_ADMIN_PASSWORD` (мінімум 16 символів). У production обов'язково задай випадковий `JWT_SECRET` довжиною не менше 32 байтів.

Налаштування `API_ADDR`, `DATABASE_DSN` і `CORS_ALLOWED_ORIGINS` описані вище. Додаткові: `JWT_SECRET`, `APP_ENV`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`, `BOOTSTRAP_ADMIN_NAME`.

### Команди локального запуску

```sh
cd backend
go mod tidy
go run ./cmd/api
```

Для локального адмін-акаунта задай `BOOTSTRAP_ADMIN_EMAIL=admin@example.com` та `BOOTSTRAP_ADMIN_PASSWORD` довжиною щонайменше 16 символів перед запуском. Не коміть робочі секрети до репозиторію.
