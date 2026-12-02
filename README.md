# EventRadar

EventRadar — афіша студентських подій і простір для пошуку компанії, команди або однодумців.

## Структура

```text
backend/
  cmd/api/                         # HTTP-сервер і маршрути
  internal/handlers/               # HTTP-обробники подій та заявок
  internal/modules/                 # акаунти, каталог, спільнота, сповіщення
  internal/platform/                # JWT, аудит і HTTP-помічники
  internal/storage/                 # SQLite, міграції та демо-дані
frontend/
  src/
    app/                            # координація сторінки й стану
    features/
      auth/                         # вхід, реєстрація та сесія
      events/                       # каталог, серверний пошук і створення
      companions/                   # пошук компанії для події
      community/                    # обране й реєстрація на події
    shared/                         # API transport, типи, дати, іконки
    widgets/                        # шапка, hero-блок, банер і footer
```

## Запуск

Потрібні Go з `backend/go.mod` і Node.js, сумісний з Vite.

```sh
cd backend
go run ./cmd/api
```

API слухає `http://localhost:8080`; SQLite за замовчуванням створюється в `backend/eventradar.db` і заповнюється демо-подіями під час першого запуску.

В іншому терміналі:

```sh
cd frontend
npm ci
npm run dev
```

Vite працює на `http://localhost:5173`. Базову адресу API можна перевизначити у `frontend/.env.local`:

```dotenv
VITE_API_URL=http://localhost:8080/api
```

Команди фронтенду: `npm run build` збирає production-версію, `npm run format` форматує вихідний код.

## Інтеграція з API

Каталог, категорії, пошук і пагінація будуються за відповідями backend. Збережені гостем події тримаються в `localStorage`; після входу вони синхронізуються з акаунтом. Для входу фронтенд надсилає Bearer JWT у пам’яті поточної вкладки.

```text
GET  /api/health
GET  /api/events
GET  /api/v1/events?q=&category=&page=&pageSize=
GET  /api/events/{id}
POST /api/events                         organizer або admin
GET  /api/events/{id}/companions
POST /api/events/{id}/companions
POST /api/auth/register
POST /api/auth/login
GET  /api/me/favorites                   авторизований акаунт
PUT  /api/me/favorites/{eventID}         авторизований акаунт
DELETE /api/me/favorites/{eventID}       авторизований акаунт
GET  /api/me/events                      авторизований акаунт
PUT  /api/me/events/{eventID}/registration авторизований акаунт
DELETE /api/me/events/{eventID}/registration авторизований акаунт
```

Реєстрація створює акаунт з роллю `student`. Студенти можуть зберігати події та позначати «піду» або «цікаво». Публікація подій доступна ролям `organizer` та `admin`; призначити організатора може адміністратор через backend.

## Налаштування та межі MVP

- Для production backend потрібні окремі `JWT_SECRET` (не менше 32 байтів), `APP_ENV=production` і `CORS_ALLOWED_ORIGINS` з доменом фронтенду. Не використовуй локальний секрет за замовчуванням у production.
- JWT зберігається лише в пам’яті вкладки; після перезавантаження потрібно увійти знову. API не має refresh-token маршруту.
- Telegram, залишений у заявці на пошук компанії, повертається списком заявок; форма попереджає про його видимість іншим.
- Backend має сповіщення та адміністративні маршрути, але окремих сторінок inbox і керування ролями у фронтенді поки немає.
