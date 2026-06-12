# Transaksi App

A full-stack transaction management application with JWT auth, dark mode, and responsive design. Built with Fastify + Drizzle + PostgreSQL and Vue 3 + PrimeVue + Tailwind CSS, served behind an Nginx reverse proxy in Docker Compose.

## Architecture

```
Nginx :8080
  ├── /api/* ──→ Fastify API :3000
  └── /*     ──→ Vue 3 + Vite :5173
```

The Nginx strips the `/api/` prefix so Fastify routes are registered without it (e.g. `/auth/login`, `/transactions`).

## Features

- **JWT authentication** — login with username/password, Bearer token for all API calls
- **Transaction CRUD** — create, edit, delete with server-side price lookup
- **Date range filtering** — filter transactions by start/end date
- **Dark mode** — enabled by default, toggle in toolbar, persisted in localStorage
- **Zod validation** — shared schema between frontend and backend, inline error messages
- **Colored tags** — product types and payment types use hsla-colored Tag components
- **Mobile responsive** — scrollable DataTable, stacked layout on small screens
- **Auto-generated codes** — transactions get unique `T-{hex}` codes on creation

## Quick Start

### Docker (recommended)

```bash
docker compose up -d
# → http://localhost:8080
```

### Local development

```bash
# Install dependencies
cd shared && npm install
cd ../api && npm install
cd ../vue && npm install
cd ..

# Start database
docker compose up -d postgres

# In separate terminals:
cd api && npm run dev     # → :3000
cd vue && npm run dev     # → :5173
```

**Login:** `admin@admin.com` / `admin`

The seed includes 3 products (Oli, Tambal Ban, Asuransi), 4 payment types (Gopay, E-money, Shopee, Cash), and 30 random transactions.

## API Reference

All endpoints except `/auth/login` require `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login with email & password |

### Transactions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/transactions?startDate=&endDate=&page=&limit=` | List transactions (date filter + pagination) |
| POST | `/api/transactions` | Create a transaction |
| PUT | `/api/transactions/:id` | Update a transaction |
| DELETE | `/api/transactions/:id` | Delete a transaction |

### Options

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/options` | List product types & payment types |

### Request body

#### Login

```json
{
  "email": "admin@admin.com",
  "password": "admin"
}
```

#### Transactions (POST/PUT)

```json
{
  "tanggal": "2026-06-11T10:00:00.000Z",
  "jenisProdukId": 1,
  "quantity": 2,
  "tipePembayaranId": 1
}
```

> `hargaSatuan` is resolved server-side from the `product_types` table — the client never sends it.

### Validation errors (400)

```json
{
  "errors": [
    { "field": "tanggal", "message": "Tanggal wajib diisi" },
    { "field": "jenisProdukId", "message": "Pilih jenis produk" }
  ]
}
```

## Database Schema

### `users`

| Column | Type | Notes |
|--------|------|-------|
| id | serial | PK |
| username | text | UNIQUE |
| password | text | bcrypt hashed |
| created_at | timestamp | default now() |

### `transactions`

| Column | Type | Notes |
|--------|------|-------|
| id | serial | PK |
| kode | text | UNIQUE, format `T-{8randomHex}` |
| tanggal | timestamp | |
| jenis_produk_id | integer | FK → product_types.id |
| quantity | integer | |
| harga_satuan | integer | resolved from product_types |
| total_harga | integer | quantity × harga_satuan |
| tipe_pembayaran_id | integer | FK → payment_types.id |
| created_at | timestamp | default now() |
| updated_at | timestamp | default now() |

### `product_types`

| Column | Type | Notes |
|--------|------|-------|
| id | serial | PK |
| name | text | UNIQUE |
| harga_satuan | integer | e.g. Oli=20000, Tambal Ban=10000, Asuransi=15000 |
| created_at | timestamp | default now() |

### `payment_types`

| Column | Type | Notes |
|--------|------|-------|
| id | serial | PK |
| name | text | UNIQUE — Gopay, E-money, Shopee, Cash |
| created_at | timestamp | default now() |

## Development

### Prerequisites

- Docker & Docker Compose (or Node.js 26+ for local dev; use `nix develop` for Node.js 26)
- PostgreSQL 17 (for tests)

### Commands

#### Backend (`api/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Hot-reload dev server with `tsx watch` |
| `npm start` | Production start |
| `npm test` | Run tests (needs postgres) |
| `npm run lint` | ESLint |
| `npm run type-check` | TypeScript check |
| `npm run format` | Prettier |
| `npm run db:push` | Push Drizzle schema to DB |
| `npm run generate:secret` | Generate JWT_SECRET into `.env` |

#### Frontend (`vue/`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build-only` | Production build |
| `npm run type-check` | vue-tsc type check |
| `npm run lint` | oxlint + ESLint |
| `npm run format` | Prettier |

### Running tests

```bash
# Start the database
docker compose up -d postgres

# Run tests locally (requires Node.js)
cd api && npm test
```

## Project Structure

```
├── shared/           # Shared Zod schemas (api + vue)
│   └── src/schemas/transaction.ts
├── api/              # Fastify backend
│   ├── src/
│   │   ├── db/          # Drizzle connection, schema, seed
│   │   ├── plugins/     # @fastify/jwt plugin
│   │   ├── routes/      # auth, transactions, options
│   │   ├── app.ts       # App factory
│   │   └── server.ts    # Entry point
│   └── test/
├── vue/              # Vue 3 frontend
│   └── src/
│       ├── components/   # AppLayout, TransactionDialog
│       ├── views/        # LoginView, TransactionsView
│       ├── stores/       # Pinia (auth, transactions)
│       ├── services/     # Axios instance
│       ├── composables/  # Dark mode toggle
│       └── router/       # Route guard
├── nginx/nginx.conf   # Reverse proxy config
├── postgres/init.sql  # DB initialization
└── docker-compose.yml
```

## Stack

| Layer | Technology |
|-------|------------|
| Backend | Fastify 5, Drizzle ORM, PostgreSQL 17 |
| Auth | @fastify/jwt, bcrypt |
| Validation | Zod (shared) |
| Frontend | Vue 3, Vite, PrimeVue (Aura), Tailwind CSS |
| State | Pinia |
| Styling | Tailwind CSS, PrimeIcons, dark mode |
| Infra | Nginx, Docker Compose, hot-reload bind mounts |
