# Battery Stock Manager

Sistem internal stok & produksi baterai — **aplikasi demo portofolio** untuk
persiapan lamaran MagangHub (stack: CodeIgniter 4 + SQL Server + React).

> **Bukan sistem asli perusahaan mana pun.** Nama produk sengaja generik
> (jenis + spesifikasi, mis. "Aki Basah NS40 12V 32Ah") dan semua data
> adalah data contoh. Tidak ada merek dagang yang dipakai.

## Teknologi

| Lapisan  | Teknologi |
| -------- | --------- |
| Backend  | CodeIgniter 4.5 (PHP ≥ 8.1), REST API JSON, JWT (`firebase/php-jwt`) |
| Database | SQL Server 2022 (grup `default`) / SQLite3 lokal (grup `development`) |
| Frontend | React 19 + Vite 6 + TypeScript + Tailwind CSS 4 |
| Auth     | Login → JWT Bearer (8 jam), filter `auth` untuk semua `/api/*` kecuali login |

## Struktur

```
battery-stock-manager/
├── backend/                 # CodeIgniter 4 (REST API)
│   ├── app/
│   │   ├── Config/          # App, Database, Filters, Routes, ...
│   │   ├── Controllers/Api/ # Auth, Dashboard, Product, StockTransaction,
│   │   │                    # ProductionOrder, Alert (+ BaseApiController)
│   │   ├── Models/          # User, Product, StockTransaction, ProductionOrder
│   │   ├── Services/        # StockService, ProductionOrderService
│   │   ├── Libraries/       # JwtAuth
│   │   ├── Filters/         # AuthFilter (JWT), CorsFilter
│   │   └── Database/
│   │       ├── Migrations/  # users, products, stock_transactions, production_orders
│   │       └── Seeds/       # admin demo + 10 produk + contoh transaksi/order
│   ├── docs/
│   │   └── sqlserver-schema.sql   # DDL T-SQL lengkap untuk SQL Server asli
│   ├── docker-compose.yml   # SQL Server 2022 (pengembangan lokal)
│   ├── public/index.php     # Front controller
│   ├── spark                # CLI CodeIgniter
│   ├── composer.json
│   └── .env.example
├── frontend/                # React 19 + Vite + Tailwind 4
│   └── src/
│       ├── lib/api.ts       # API client + tipe data
│       ├── context/AuthContext.tsx
│       ├── components/      # Layout, Modal, Badge, StatCard
│       └── pages/           # Login, Dashboard, Produk, Transaksi Stok, Order Produksi
├── docs/
│   ├── API.md               # Daftar endpoint + contoh request/response
│   └── TESTING.md           # Test case manual per fitur
└── README.md                # (file ini)
```

## Menjalankan backend

### Syarat

- PHP ≥ 8.1 (+ ekstensi `sqlsrv`/`pdo_sqlsrv` bila memakai SQL Server,
  `sqlite3`/`pdo_sqlite` bila memakai SQLite) dan Composer.
- Node.js ≥ 18 (untuk frontend).

### Opsi A — SQLite lokal (paling cepat, tanpa SQL Server)

```bash
cd backend
composer install
cp .env.example .env
# .env sudah berisi CI_ENVIRONMENT=development → grup database "development" (SQLite)
php spark migrate
php spark db:seed
php spark serve
# API jalan di http://localhost:8080
```

File database dibuat di `backend/writable/database.sqlite`.

### Opsi B — SQL Server asli (via Docker)

```bash
cd backend
docker compose up -d            # SQL Server 2022 di localhost:1433
composer install
cp .env.example .env
# Ubah di .env: CI_ENVIRONMENT=production
# (grup "default" → SQL Server; kredensial ada di .env.example)
php spark migrate
php spark db:seed
php spark serve
```

Alternatif tanpa migrasi: jalankan `backend/docs/sqlserver-schema.sql`
langsung di SQL Server (SSMS / sqlcmd). Lihat catatan hash admin di
kepala file tersebut.

### Akun demo

| | |
| --- | --- |
| Email | `admin@demo.local` |
| Password | `demo1234` |

Akun ini **hanya untuk demo** (dibuat oleh `UserSeeder`, password
disimpan sebagai hash). Jangan pernah dipakai di luar demo; ganti
`JWT_SECRET` di `.env` sebelum dipakai di tempat lain.

## Menjalankan frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Untuk menembak backend di alamat lain:

```bash
VITE_API_URL=http://localhost:8080/api npm run dev
```

### Mode demo (tanpa backend)

Tanpa `VITE_API_URL` (atau dengan `VITE_DEMO_MODE=true`), frontend
berjalan dalam mode demo: semua operasi dilayani data contoh di
browser, tanpa server. Cocok untuk deploy showcase dan screenshot.
Lihat [docs/DEMO.md](docs/DEMO.md).

```bash
VITE_DEMO_MODE=true npm run dev
```

Build produksi:

```bash
npm run build      # tsc + vite build → folder dist/
npm run preview    # pratinjau hasil build di http://localhost:4173
```

## API

Semua endpoint mengembalikan JSON dengan format konsisten:

```json
{ "success": true, "data": { "...": "..." }, "message": "OK" }
```

Gagal:

```json
{ "success": false, "message": "Penjelasan error", "errors": { "field": "pesan" } }
```

Ringkasan endpoint (detail + contoh di [`docs/API.md`](docs/API.md)):

| Method | Endpoint | Keterangan |
| ------ | -------- | ---------- |
| POST | `/api/auth/login` | Login → token JWT |
| GET | `/api/dashboard/stats` | Total produk, total stok, stok menipis, order aktif |
| GET/POST/PUT/DELETE | `/api/products` | CRUD produk (`?q=`, `?category=`, `?page=`) |
| GET/POST | `/api/stock-transactions` | Riwayat + catat stok masuk/keluar |
| GET/POST | `/api/production-orders` | Daftar + buat order produksi |
| PUT | `/api/production-orders/{id}/status` | Ubah status (PENDING → ON_PROCESS → DONE) |
| GET | `/api/alerts/low-stock` | Produk dengan stok ≤ batas minimum |

Semua endpoint kecuali login wajib header `Authorization: Bearer <token>`.

## Pengujian

Test case manual per fitur (happy path, edge case, error case) ada di
[`docs/TESTING.md`](docs/TESTING.md).

## Catatan keamanan (demo)

- JWT memakai kunci dari env `JWT_SECRET` — default di `.env.example`
  hanya untuk demo lokal.
- Password admin demo (`demo1234`) dan password SA SQL Server di
  `docker-compose.yml` hanya untuk demo lokal.
- Tidak ada secret asli di repo ini — hanya `.env.example`.
