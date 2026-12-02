# EventRadar

EventRadar — афіша студентських подій і простір для пошуку компанії, команди або однодумців.

## Структура репозиторію

```text
backend/
  cmd/api/                       # запуск HTTP API та реєстрація маршрутів
  internal/handlers/             # HTTP-обробники подій і заявок
  internal/models/               # контракти JSON для API
  internal/storage/              # SQLite, міграції та демо-дані
frontend/
  src/
    app/                         # збірка сторінки й координація стану
    features/
      events/                    # каталог, фільтри, створення та API подій
      companions/                # список і створення заявок на пошук компанії
    shared/                      # API transport, типи, дати та спільні іконки
    widgets/                     # шапка, hero-блок, банер спільноти й footer
```

## Запуск API

Потрібен Go, який відповідає версії в `backend/go.mod`.

```sh
cd backend
go run ./cmd/api
```

API слухає `http://localhost:8080`. SQLite створює `eventradar.db` у поточній директорії та додає три демо-події під час першого запуску.

## Запуск фронтенду

Потрібен Node.js, сумісний із встановленою версією Vite.

```sh
cd frontend
npm ci
npm run dev
```

Vite запускається на `http://localhost:5173`. За замовчуванням API-клієнт звертається до `http://localhost:8080/api`. Іншу адресу можна вказати у `frontend/.env.local`:

```dotenv
VITE_API_URL=http://localhost:8080/api
```

Для production-збірки виконай `npm run build`; готові файли потраплять у `frontend/dist`.
Форматування вихідного коду: `npm run format`.

## Дані та API

Фронтенд працює з відповідями API, не з вбудованим списком подій. Категорії формуються з отриманих подій, а пошук і фільтри застосовуються до завантажених записів.

```text
GET  /api/health
GET  /api/events
POST /api/events
GET  /api/events/{id}/companions
POST /api/events/{id}/companions
```

Створення події надсилає поля `title`, `description`, `category`, `location`, `startsAt` та `organizer`. Заявка на пошук компанії надсилає `name`, `telegram`, `role` та `comment`. Схеми визначені в `backend/internal/models`.

Збережені події зберігаються в `localStorage` цього браузера. Нові події та заявки зберігаються через backend у SQLite.

## Поточні межі MVP

- Авторизації й перевірки власника події немає; створювати події та заявки може будь-який клієнт API.
- Telegram-контакт заявки повертається endpoint’ом списку; сторінка попереджає автора, що контакт буде видимий іншим.
- CORS backend зараз дозволяє локальні адреси Vite. Для публічного розгортання потрібно задати дозволений домен.
- Фільтри та пошук поки працюють у браузері після завантаження списку; пагінації й серверного пошуку API не має.
