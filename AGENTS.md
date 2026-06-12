# Project: Transaksi App

> **⚠️ Keep this file up to date.** Whenever you add/remove files, change configs, update deps, or modify the architecture, update AGENTS.md. Future sessions rely on it.

Backend (Fastify + Drizzle + PostgreSQL) + Frontend (Vue 3 + Vite) behind Nginx proxy, all in Docker Compose.

## Architecture

```
Nginx :8080
  ├── /api/* ──→ Fastify API :3000 (prefix stripped — Fastify sees /auth, /transactions)
  └── /*     ──→ Vue Vite dev :5173 (with HMR WebSocket support)
```

### Key routing detail

Nginx strips the `/api/` prefix. Fastify registers routes **without** `/api/`:
- `app.ts`: prefixes are `/auth` and `/transactions` (not `/api/auth`, `/api/transactions`)
- Tests use `app.inject()` directly (no nginx), so URLs are `/auth/login`, `/transactions`

## Directory Structure

```
/
├── .env.example         # Template: DATABASE_URL, JWT_SECRET
├── .gitignore           # Ignores /.env
├── AGENTS.md
├── docker-compose.yml   # nginx + api + vue + postgres
├── postgres/init.sql    # Creates app_test DB on first startup
├── nginx/nginx.conf     # Reverse proxy config
├── api/                 # Fastify backend
│   ├── Dockerfile       # CMD: drizzle-kit push && npm run dev
│   ├── package.json     # type: module, scripts (dev/start/test/lint/format/generate:secret)
│   ├── tsconfig.json    # module: NodeNext, include: src/**/*.ts, test/**/*.ts
│   ├── drizzle.config.ts
│   ├── vitest.config.ts # Sets DATABASE_URL for tests
│   ├── scripts/generate-secret.ts  # Generates random JWT_SECRET into root .env
│   ├── src/
│   │   ├── server.ts    # Entry: seed → buildApp → listen
│   │   ├── app.ts       # Factory: register authPlugin + routes
│   │   ├── db/
│   │   │   ├── connection.ts  # Drizzle + pg Pool from DATABASE_URL
│   │   │   ├── schema.ts     # users + transactions tables
│   │   │   └── seed.ts       # Insert admin user if empty
│   │   ├── plugins/
│   │   │   └── auth.ts       # @fastify/jwt plugin (wrapped in fp())
│   │   └── routes/
│   │       ├── auth.ts       # POST /login
│   │       └── transactions.ts # GET/POST/PUT/DELETE /transactions
│   └── test/
│       └── api.test.ts  # 8 tests (auth + CRUD)
└── vue/                 # Vue 3 + Vite frontend
```

## Database (PostgreSQL 17)

Two tables defined in `schema.ts`. Drizzle ORM returns **camelCase** keys (e.g. `totalHarga`, `jenisProduk`) from `.returning()`.

### users
| Column | Type | Notes |
|---|---|---|
| id | serial | PK |
| username | text | UNIQUE |
| password | text | bcrypt hashed |
| created_at | timestamp | default now() |

### transactions
| Column | Type | Notes |
|---|---|---|
| id | serial | PK |
| kode | text | UNIQUE, format T-{8randomHex} |
| tanggal | timestamp | |
| jenis_produk | text | Oli / Tambal Ban / Asuransi |
| quantity | integer | |
| harga_satuan | integer | |
| total_harga | integer | computed server-side: quantity × harga_satuan |
| tipe_pembayaran | text | Gopay / E-money / Shopee / Cash |
| created_at | timestamp | default now() |
| updated_at | timestamp | default now() |

## Seed User

| Username | Password |
|----------|----------|
| admin | admin |

Auto-inserted on server start if users table is empty (`seed.ts`).

## API Endpoints

All except `/auth/login` require `Authorization: Bearer <token>`.

### Auth
| Method | Path (via nginx) | Path (direct) |
|---|---|---|
| POST | `/api/auth/login` | `/auth/login` |

### Transactions
| Method | Path (via nginx) | Path (direct) | Description |
|---|---|---|---|
| GET | `/api/transactions?startDate=&endDate=` | `/transactions?startDate=&endDate=` | List with date filter |
| POST | `/api/transactions` | `/transactions` | Create |
| PUT | `/api/transactions/:id` | `/transactions/:id` | Update |
| DELETE | `/api/transactions/:id` | `/transactions/:id` | Delete |

## Docker Compose

```yaml
services:
  nginx:     nginx:alpine       :8080 (mount ./nginx/nginx.conf)
  api:       build: ./api       :3000 (mount ./api:/app, env_file ./.env)
  vue:       build: ./vue       :5173 (mount ./vue:/app, /app/node_modules)
  postgres:  postgres:17-alpine :5432 (volume pgdata, init.sql, healthcheck)
```

The `api` service has NO anonymous volume for node_modules — it relies on the host's `./api/node_modules` via bind mount. Run `npm install` locally after pulling.

The `vue` service still has `- /app/node_modules` anonymous volume (may need same fix if broken).

## Common Commands (from api/)

```bash
npm run dev              # tsx watch src/server.ts (hot reload)
npm run start            # tsx src/server.ts
npm test                 # vitest run (needs postgres running)
npm run lint             # eslint .
npm run format           # prettier --write .
npm run db:push          # drizzle-kit push (sync schema to DB)
npm run generate:secret  # generate random JWT_SECRET into root .env
```

## Running

### Full stack (Docker Compose)
```bash
docker compose up -d
# Access: http://localhost:8080
```

### Tests only
```bash
docker compose up -d postgres   # start database
cd api && npm test              # runs vitest against app_test DB
```

## Known Gotchas

### 1. Fastify plugin encapsulation
`app.decorate()` inside a plugin is NOT visible to sibling plugins by default. Always wrap shared plugins with `fastify-plugin` (`fp()`):
```ts
export const authPlugin = fp(async (app) => { ... })
```

### 2. Drizzle returns camelCase
Despite `integer('total_harga')` in the DB, `.returning()` returns objects with camelCase JS keys: `{ totalHarga }`. Write tests/consumers accordingly.

### 3. Anonymous Docker volumes start empty
`- /app/node_modules` creates a fresh empty volume that does NOT inherit from the image. Prefer host bind mounts for node_modules, or initialize explicitly.

### 4. Nginx `/api/` prefix stripping
`proxy_pass http://api:3000/;` (with trailing slash) strips the matched prefix. Expect Fastify to receive `/auth` not `/api/auth`. If you add `proxy_pass` without a trailing slash, nginx may still strip — test empirically.

### 5. .env file location
The root `.env` is used by Docker Compose (`env_file: ./.env`). Tests use `DATABASE_URL` hardcoded in `vitest.config.ts`. Generate a secret with `npm run generate:secret` in `api/`.
