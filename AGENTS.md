# Project: Transaksi App

> **⚠️ Keep this file up to date.** Whenever you add/remove files, change configs, update deps, or modify the architecture, update AGENTS.md. Future sessions rely on it.

Backend (Fastify + Drizzle + PostgreSQL) + Frontend (Vue 3 + Vite + PrimeVue + Tailwind CSS) behind Nginx proxy, all in Docker Compose.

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
├── flake.nix            # Nix devshell (Node.js 26)
├── flake.lock           # Nix input lock
├── docker-compose.yml   # nginx + api + vue + postgres
├── postgres/init.sql    # Creates app_test DB on first startup
├── nginx/nginx.conf     # Reverse proxy config
├── shared/              # Shared Zod schemas used by both api & vue
│   ├── package.json     # @app/shared, dep: zod
│   ├── tsconfig.json
│   └── src/schemas/
│       ├── transaction.ts  # TransactionSchema (z.object) + TransactionInput type
│       └── auth.ts         # LoginSchema (z.object)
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
│   │       ├── transactions.ts # GET/POST/PUT/DELETE /transactions
│   │       └── options.ts    # GET /options (product + payment types)
│   └── test/
│       └── api.test.ts  # 11 tests (auth + CRUD + date filter + pagination)
└── vue/                 # Vue 3 + Vite frontend
    ├── Dockerfile       # CMD: vite dev
    ├── package.json     # primevue, tailwindcss, axios, pinia, vue-router
    ├── vite.config.ts   # plugins: tailwindcss, vue, devtools
    └── src/
        ├── main.ts      # Entry: PrimeVue (Aura theme), Pinia, Router, ToastService
        ├── App.vue      # Wraps <AppLayout />
        ├── assets/
        │   └── main.css # Tailwind + PrimeIcons imports
        ├── components/
        │   ├── AppLayout.vue       # Top navbar (title + logout) + <router-view />
        │   └── TransactionDialog.vue # Create/Edit modal form
        ├── views/
        │   ├── LoginView.vue       # Card with username/password, error on failure
        │   └── TransactionsView.vue # DataTable + date filter + CRUD + confirm delete
        ├── stores/
        │   ├── auth.ts             # Pinia store: login/logout, JWT in localStorage
        │   └── transactions.ts     # Pinia store: fetch/create/update/remove
        ├── services/
        │   └── api.ts              # Axios instance, baseURL: /api, JWT interceptor
        ├── composables/
        │   └── useDarkMode.ts      # Dark mode toggle with localStorage
        └── router/
            └── index.ts            # Routes: /login (public), / (protected), nav guard
```

## Database (PostgreSQL 17)

Four tables defined in `schema.ts`. Drizzle ORM returns **camelCase** keys (e.g. `totalHarga`, `jenisProduk`) from `.returning()`.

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
| jenis_produk_id | integer | FK → product_types.id |
| quantity | integer | |
| harga_satuan | integer | |
| total_harga | integer | computed server-side: quantity × harga_satuan |
| tipe_pembayaran_id | integer | FK → payment_types.id |
| created_at | timestamp | default now() |
| updated_at | timestamp | default now() |

### product_types
| Column | Type | Notes |
|---|---|---|
| id | serial | PK |
| name | text | UNIQUE, e.g. "Oli", "Tambal Ban", "Asuransi" |
| harga_satuan | integer | default 0, e.g. Oli=20000, Tambal Ban=10000, Asuransi=15000 |
| created_at | timestamp | default now() |

### payment_types
| Column | Type | Notes |
|---|---|---|
| id | serial | PK |
| name | text | UNIQUE, e.g. "Gopay", "E-money", "Shopee", "Cash" |
| created_at | timestamp | default now() |

## Seed User

| Email | Password |
|----------|----------|
| admin@admin.com | admin |

Auto-inserted on server start if users table is empty (`seed.ts`).

## API Endpoints

All except `/auth/login` require `Authorization: Bearer <token>`.

### Auth
| Method | Path (via nginx) | Path (direct) | Description |
|---|---|---|---|
| POST | `/api/auth/login` | `/auth/login` | Login with email & password |

### Transactions
| Method | Path (via nginx) | Path (direct) | Description |
|---|---|---|---|
| GET | `/api/transactions?startDate=&endDate=&page=&limit=` | `/transactions?startDate=&endDate=&page=&limit=` | List with date filter + pagination |
| POST | `/api/transactions` | `/transactions` | Create |
| PUT | `/api/transactions/:id` | `/transactions/:id` | Update |
| DELETE | `/api/transactions/:id` | `/transactions/:id` | Delete |

### Options
| Method | Path (via nginx) | Path (direct) | Description |
|---|---|---|---|
| GET | `/api/options` | `/options` | List product types & payment types |

## Validation

Both `POST /auth/login`, `POST /transactions`, and `PUT /transactions` use shared Zod schemas (`shared/src/schemas/`). Invalid requests return `400` with:

```json
{
  "errors": [
    { "field": "tanggal", "message": "Tanggal wajib diisi" },
    { "field": "jenisProdukId", "message": "Pilih jenis produk" }
  ]
}
```

## Frontend Components & Flow

- **LoginView**: Card layout with `InputText` (email) + `Password`. Validated with Zod before submit, inline error messages per field. Calls `authStore.login()`. On success → redirect to `/`.
- **TransactionsView**: PrimeVue `DataTable` with sort/paginator. Date filter row with two `DatePicker`s. Actions: Tambah (opens dialog), Edit (pencil icon), Delete (trash icon with ConfirmDialog).
- **TransactionDialog**: Modal form for create/edit. Fields: tanggal (DatePicker with time), jenis_produk (Select), quantity/harga_satuan (InputNumber), total_harga (disabled, auto-computed), tipe_pembayaran (Select). Validated with Zod before submit, inline error messages per field.
- **Auth guard**: `router.beforeEach` redirects unauthenticated users to `/login`, and redirects logged-in users away from `/login` to `/`.
- **Dark mode**: Enabled by default via `.dark` class on `<html>`. Toggle button in AppLayout toolbar. Persisted in localStorage.
- **Tag colors**: Jenis Produk and Pembayaran columns use colored Tag components. Colors are hsla-based, cycled from an 8-color palette mapped per option label.

## Nix Devshell

A `flake.nix` at the project root provides a devshell with Node.js 26:

```bash
nix develop
```

## Docker Compose

```yaml
services:
  nginx:     nginx:alpine       :8080 (mount ./nginx/nginx.conf)
  api:       build: . / api/Dockerfile  :3000 (mount ./api:/app + /app/node_modules + ./shared:/shared, env_file ./.env)
  vue:       build: . / vue/Dockerfile  :5173 (mount ./vue:/app + /app/node_modules + ./shared:/shared)
  postgres:  postgres:17-alpine :5432 (volume pgdata, init.sql, healthcheck)
```

Dependencies are installed during the Docker build (the `RUN npm install` step). An anonymous volume (`/app/node_modules`) prevents the bind mount from hiding the container's `node_modules`.

## Common Commands

### Backend (from api/)
```bash
npm run dev              # tsx watch src/server.ts (hot reload)
npm run start            # tsx src/server.ts
npm test                 # vitest run (needs postgres running)
npm run lint             # eslint .
npm run type-check       # tsc --noEmit
npm run format           # prettier --write .
npm run db:push          # drizzle-kit push (sync schema to DB)
npm run generate:secret  # generate random JWT_SECRET into root .env
```

### Frontend (from vue/)
```bash
npm run dev              # vite (hot reload)
npm run build-only       # vite build
npm run type-check       # vue-tsc --build
npm run lint             # oxlint + eslint
npm run format           # prettier --write src/
```

### Shared schema (from shared/)
```bash
npm install              # installs zod dependency
```

## Running

### Full stack (Docker Compose)
```bash
docker compose up -d
# Access: http://localhost:8080
# No need to npm install on host — deps installed during Docker build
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

### 3. `@app/shared` symlink in Docker
Both services bind-mount `./shared:/shared` so the npm `file:` symlink (`node_modules/@app/shared -> ../../../shared`) resolves inside containers. If the container can't find `@app/shared`, ensure the mount is present in `docker-compose.yml`.

### 4. Vitest resolve alias for `@app/shared`
Tests use `app.inject()` directly. The vitest config (`vitest.config.ts`) has a `resolve.alias` mapping `@app/shared → ../shared/src` so Vite resolves the package correctly during tests.

### 5. Vite resolve alias for `@app/shared`
The Vue `vite.config.ts` also has the same `resolve.alias` for `@app/shared → ../shared/src`, so Vite resolves the shared module during dev and build.

### 6. Nginx `/api/` prefix stripping
`proxy_pass http://api:3000/;` (with trailing slash) strips the matched prefix. Expect Fastify to receive `/auth` not `/api/auth`. If you add `proxy_pass` without a trailing slash, nginx may still strip — test empirically.

### 7. .env file location
The root `.env` is used by Docker Compose (`env_file: ./.env`). Tests use `DATABASE_URL` hardcoded in `vitest.config.ts`. Generate a secret with `npm run generate:secret` in `api/`.

### 8. Stale `node_modules` anonymous volume
When deps change (you add/remove a package), rebuild the image and run `docker compose down -v` to clear the anonymous `node_modules` volume, otherwise the old volume shadows the new image's deps.
