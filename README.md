# Transaksi App

Aplikasi manajemen transaksi dengan backend Fastify + PostgreSQL dan frontend Vue.

## Requirements

- **Docker** & **Docker Compose** (untuk menjalankan PostgreSQL dan aplikasi secara containerized)
- **Node.js** >= 22 (jika ingin menjalankan tanpa Docker)
- **npm** (package manager)

## Cara Installasi

```bash
# Clone repo
git clone <repo-url>
cd transaksi-app

# Install dependencies backend
cd api
npm install

# Install dependencies frontend
cd ../vue
npm install
```

## Cara Menjalankan Aplikasi

### Dengan Docker Compose (recommended)

```bash
# Start semua services
docker compose up -d

# Services:
# - Nginx: http://localhost:8080
# - Fastify API: http://localhost:3000
# - Vue Frontend: http://localhost:5173
# - PostgreSQL: localhost:5432
```

### Tanpa Docker (development)

**1. Start PostgreSQL** (pastikan PostgreSQL running di `localhost:5432`)

```bash
# Buat database
createdb app
createdb app_test
```

**2. Set environment variables**
```bash
export DATABASE_URL=postgres://user:pass@localhost:5432/app
export JWT_SECRET=dev-secret
```

**3. Push schema & seed data**
```bash
cd api
npm run db:push
```

**4. Start backend**
```bash
cd api
npm run dev
```

**5. Start frontend (terpisah)**
```bash
cd vue
npm run dev
```

## Seed User

Default user untuk login:

| Username | Password |
|----------|----------|
| `admin`  | `admin`  |

## API Endpoints

Semua endpoint kecuali `/api/auth/login` memerlukan Bearer token.

### Auth

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/auth/login` | Login,返回 `{ token }` |

### Transaksi

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/transactions?startDate=&endDate=` | List transaksi (dengan filter tanggal opsional) |
| POST | `/api/transactions` | Tambah transaksi baru |
| PUT | `/api/transactions/:id` | Edit transaksi |
| DELETE | `/api/transactions/:id` | Hapus transaksi |

### Format Request Body (POST/PUT)

```json
{
  "tanggal": "2026-06-11T10:00:00.000Z",
  "jenis_produk": "Oli",
  "quantity": 2,
  "harga_satuan": 20000,
  "tipe_pembayaran": "Gopay"
}
```

### Jenis Produk & Harga

| Produk      | Harga |
|-------------|-------|
| Oli         | 20000 |
| Tambal Ban  | 10000 |
| Asuransi    | 15000 |

### Tipe Pembayaran

- Gopay
- E-money
- Shopee
- Cash

## Cara Menjalankan Automated Test

```bash
# Pastikan PostgreSQL running dengan database 'app_test'
docker compose up -d postgres

# Jalankan tests
cd api
npm test
```

Output:
```
✓ test/api.test.ts (8 tests)
  ✓ Auth > should login with valid credentials
  ✓ Auth > should reject invalid credentials
  ✓ Transactions > should reject unauthenticated request
  ✓ Transactions > should create a transaction
  ✓ Transactions > should list transactions
  ✓ Transactions > should filter transactions by date
  ✓ Transactions > should update a transaction
  ✓ Transactions > should delete a transaction
```

## Informasi Aplikasi

- **Backend**: Fastify 5 + TypeScript + Drizzle ORM + PostgreSQL
- **Auth**: JWT Bearer token via @fastify/jwt
- **Kode transaksi**: Auto-generate format `T-{random8char}`
- **Total harga**: Dihitung server-side (`quantity * harga_satuan`)
- **Database**: PostgreSQL 17 via Docker
- **ORM**: Drizzle ORM dengan auto-push schema
