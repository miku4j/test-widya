# Transaksi App

Fastify + Drizzle + PostgreSQL backend, Vue 3 + PrimeVue + Tailwind frontend, Nginx proxy, all in Docker Compose.

## Quick Start

```bash
cd shared && npm install
cd ../api && npm install
cd ../vue && npm install
cd .. && docker compose up -d
# → http://localhost:8080
```

Login: `admin` / `admin`. Seed includes 3 products, 4 payment types, 30 random transactions.

## API

| Method | Endpoint | Auth |
|--------|----------|------|
| POST | `/api/auth/login` | No |
| GET | `/api/transactions?startDate=&endDate=` | Yes |
| POST/PUT | `/api/transactions` | Yes |
| DELETE | `/api/transactions/:id` | Yes |
| GET | `/api/options` | Yes |

```json
// POST/PUT /api/transactions
{ "tanggal": "2026-06-11T10:00:00.000Z", "jenisProdukId": 1, "quantity": 2, "tipePembayaranId": 1 }

// Response on validation error (400)
{ "errors": [{ "field": "tanggal", "message": "Tanggal wajib diisi" }] }
```

## Run Tests

```bash
docker compose up -d postgres && cd api && npm test
```

## Products & Prices

| Produk | Harga |
|--------|-------|
| Oli | 20000 |
| Tambal Ban | 10000 |
| Asuransi | 15000 |

Payments: Gopay, E-money, Shopee, Cash.

## Stack

- Backend: Fastify 5, Drizzle ORM, PostgreSQL 17, JWT auth, Zod validation
- Frontend: Vue 3, Vite, PrimeVue (Aura), Tailwind CSS, Pinia, dark mode + responsive
- Infra: Nginx reverse proxy, Docker Compose with hot-reload bind mounts
