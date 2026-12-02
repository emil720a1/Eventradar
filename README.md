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

The API listens at `http://localhost:8080`. SQLite creates `eventradar.db` in the current directory and seeds three demo events on first run.

## API endpoints

```text
GET  /api/health
GET  /api/events?category=Хакатон
POST /api/events
GET  /api/events/{id}/companions
POST /api/events/{id}/companions
```

Example event body:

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

Example companion body:

```json
{
  "name": "Олег",
  "telegram": "@oleh_dev",
  "role": "Шукаю команду",
  "comment": "Можу допомогти з бекендом на Go"
}
```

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
