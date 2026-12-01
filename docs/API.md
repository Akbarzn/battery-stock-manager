# API — Battery Stock Manager

Base URL (lokal): `http://localhost:8080/api`

Semua endpoint mengembalikan JSON dengan format konsisten:

```json
{ "success": true, "data": ..., "message": "..." }
```

Error:

```json
{ "success": false, "message": "...", "errors": { "field": "pesan" } }
```

## Autentikasi

Semua endpoint kecuali `POST /api/auth/login` wajib header:

```
Authorization: Bearer <token>
```

Tanpa token / token kedaluwarsa → `401`:

```json
{ "success": false, "message": "Token tidak valid atau sudah kedaluwarsa. Silakan login kembali." }
```

---

## POST /api/auth/login

Body:

```json
{ "email": "admin@demo.local", "password": "demo1234" }
```

Response sukses (`200`):

```json
{
  "success": true,
  "data": {
    "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "user": { "id": 1, "name": "Admin Demo", "email": "admin@demo.local", "role": "admin" }
  },
  "message": "Login berhasil."
}
```

Response gagal (`401`):

```json
{ "success": false, "message": "Email atau password salah." }
```

Validasi gagal (`422`): email wajib format email, password minimal 6 karakter.

---

## GET /api/dashboard/stats

Response sukses (`200`):

```json
{
  "success": true,
  "data": {
    "total_products": 10,
    "total_stock": 144,
    "low_stock_count": 4,
    "active_orders": 3,
    "low_stock_products": [
      { "id": 8, "sku": "AKB-K70-70", "name": "Aki Kering 12V 70Ah", "category": "Kering",
        "voltage": 12, "capacity_ah": 70, "price": 975000, "stock": 3, "min_stock": 10 }
    ],
    "recent_transactions": [
      { "id": 8, "product_id": 5, "product_name": "Aki Basah N100 12V 100Ah",
        "sku": "AKB-N100-100", "type": "out", "qty": 3,
        "note": "Pengiriman ke distributor", "created_at": "2026-12-01 14:30:00" }
    ],
    "stock_by_category": [
      { "category": "Basah", "total_stock": 67 },
      { "category": "Hybrid", "total_stock": 20 },
      { "category": "Kering", "total_stock": 57 }
    ]
  },
  "message": "OK"
}
```

---

## Produk

### GET /api/products

Query: `?q=` (cari nama/SKU), `?category=Basah|Kering|Hybrid`,
`?page=` (default 1), `?per_page=` (default 20, maks 100).

Contoh: `GET /api/products?q=NS40&category=Basah&page=1&per_page=10`

Response sukses (`200`):

```json
{
  "success": true,
  "data": {
    "items": [
      { "id": 1, "sku": "AKB-NS40-32", "name": "Aki Basah NS40 12V 32Ah",
        "category": "Basah", "voltage": 12, "capacity_ah": 32,
        "price": 485000, "stock": 24, "min_stock": 10,
        "created_at": "2026-12-02 10:00:00", "updated_at": "2026-12-02 10:00:00" }
    ],
    "total": 1, "page": 1, "per_page": 10
  },
  "message": "OK"
}
```

### GET /api/products/{id}

Response sukses (`200`): satu objek produk. Tidak ditemukan → `404`
`{ "success": false, "message": "Produk tidak ditemukan." }`.

### POST /api/products

Body:

```json
{
  "sku": "AKB-K80-80",
  "name": "Aki Kering 12V 80Ah",
  "category": "Kering",
  "voltage": 12,
  "capacity_ah": 80,
  "price": 1050000,
  "stock": 10,
  "min_stock": 5
}
```

Response sukses (`201`): objek produk yang baru dibuat.
Validasi gagal (`422`): mis. kategori bukan Basah/Kering/Hybrid,
harga negatif, stok negatif. SKU duplikat → `422`
`{ "success": false, "message": "SKU sudah dipakai produk lain." }`.

### PUT /api/products/{id}

Body sama seperti POST. Response sukses (`200`): objek produk terbaru.
Tidak ditemukan → `404`. SKU dipakai produk lain → `422`.

### DELETE /api/products/{id}

Response sukses (`200`):

```json
{ "success": true, "data": null, "message": "Produk berhasil dihapus." }
```

Tidak ditemukan → `404`. Produk sudah punya transaksi/order → `409`:

```json
{ "success": false, "message": "Produk tidak bisa dihapus karena sudah memiliki transaksi stok atau order produksi." }
```

---

## Transaksi Stok

### GET /api/stock-transactions

Query: `?product_id=` (filter), `?page=`, `?per_page=`.

Response sukses (`200`):

```json
{
  "success": true,
  "data": {
    "items": [
      { "id": 1, "product_id": 1, "product_name": "Aki Basah NS40 12V 32Ah",
        "sku": "AKB-NS40-32", "type": "in", "qty": 20,
        "note": "Terima dari lini produksi", "created_at": "2026-11-26 09:00:00" }
    ],
    "total": 8, "page": 1, "per_page": 10
  },
  "message": "OK"
}
```

### POST /api/stock-transactions

Body:

```json
{ "product_id": 1, "type": "in", "qty": 20, "note": "Terima dari lini produksi" }
```

- `type`: `in` (stok masuk) atau `out` (stok keluar).
- `qty`: bilangan bulat > 0.
- Stok produk diperbarui dalam transaksi database yang sama.

Response sukses (`201`):

```json
{
  "success": true,
  "data": {
    "transaction": { "id": 9, "product_id": 1, "type": "in", "qty": 20,
                     "note": "Terima dari lini produksi", "user_id": 1,
                     "created_at": "2026-12-02 10:15:00" },
    "product": { "id": 1, "sku": "AKB-NS40-32", "stock": 44, "...": "..." }
  },
  "message": "Transaksi stok berhasil dicatat."
}
```

Stok keluar melebihi stok saat ini → `422`:

```json
{ "success": false, "message": "Stok tidak mencukupi. Stok saat ini: 3." }
```

Produk tidak ditemukan → `422` `{ "success": false, "message": "Produk tidak ditemukan." }`.

---

## Order Produksi

### GET /api/production-orders

Query: `?status=PENDING|ON_PROCESS|DONE`, `?page=`, `?per_page=`.

Response sukses (`200`):

```json
{
  "success": true,
  "data": {
    "items": [
      { "id": 2, "order_no": "PO-20261202-0002", "product_id": 6,
        "product_name": "Aki Kering 12V 45Ah", "sku": "AKB-K45-45",
        "qty": 40, "status": "ON_PROCESS",
        "started_at": "2026-12-01 08:00:00", "finished_at": null,
        "created_at": "2026-12-01 07:30:00" }
    ],
    "total": 4, "page": 1, "per_page": 10
  },
  "message": "OK"
}
```

### POST /api/production-orders

Body:

```json
{ "product_id": 3, "qty": 30 }
```

Nomor order dibuat otomatis (`PO-YYYYMMDD-XXXX`), status awal `PENDING`.
Response sukses (`201`): objek order yang baru dibuat.
Produk tidak ditemukan → `422`.

### PUT /api/production-orders/{id}/status

Body:

```json
{ "status": "ON_PROCESS" }
```

Alur yang diizinkan: `PENDING → ON_PROCESS → DONE` (berurutan, tidak
boleh mundur atau loncat). Saat `ON_PROCESS`, `started_at` dicatat;
saat `DONE`, `finished_at` dicatat.

Response sukses (`200`): objek order terbaru.
Order tidak ditemukan → `404`. Transisi tidak diizinkan → `422`:

```json
{ "success": false, "message": "Transisi status tidak diizinkan: DONE → ON_PROCESS. Alur yang berlaku: PENDING → ON_PROCESS → DONE." }
```

---

## GET /api/alerts/low-stock

Response sukses (`200`):

```json
{
  "success": true,
  "data": {
    "items": [
      { "id": 8, "sku": "AKB-K70-70", "name": "Aki Kering 12V 70Ah",
        "category": "Kering", "voltage": 12, "capacity_ah": 70,
        "price": 975000, "stock": 3, "min_stock": 10 }
    ],
    "count": 4
  },
  "message": "OK"
}
```
