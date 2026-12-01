# TESTING — Battery Stock Manager

Test case manual untuk backend (via curl / Postman) dan frontend.
Jalankan backend dengan SQLite lokal dulu (lihat README.md), lalu
login untuk mendapatkan token:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@demo.local","password":"demo1234"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")
```

Semua request berikut memakai header `-H "Authorization: Bearer $TOKEN"`
(kecuali yang memang menguji tanpa token).

---

## 1. Autentikasi

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 1.1 | Happy path | POST `/api/auth/login` dengan `admin@demo.local` / `demo1234` | `200`, `success: true`, ada `data.token` dan `data.user` |
| 1.2 | Password salah | POST login dengan password `salah123` | `401`, `success: false`, pesan "Email atau password salah." |
| 1.3 | Email tidak terdaftar | POST login dengan email `tidak@ada.local` | `401`, pesan sama seperti 1.2 (tidak membocorkan email terdaftar) |
| 1.4 | Validasi | POST login tanpa `password` | `422`, ada `errors.password` |
| 1.5 | Tanpa token | GET `/api/products` tanpa header Authorization | `401` |
| 1.6 | Token palsu | GET `/api/products` dengan `Bearer xxx.palsu` | `401` |

## 2. Dashboard

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 2.1 | Happy path | GET `/api/dashboard/stats` | `200`; `total_products` = 10, `low_stock_count` = 4, `active_orders` = 3 |
| 2.2 | Konsistensi | Bandingkan `total_stock` dengan jumlah stok di GET `/api/products` | Angkanya sama |
| 2.3 | Tanpa token | GET `/api/dashboard/stats` tanpa token | `401` |

## 3. Produk (CRUD)

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 3.1 | List | GET `/api/products` | `200`, `data.items` 10 produk, `data.total` = 10 |
| 3.2 | Cari | GET `/api/products?q=NS40` | Hanya produk yang nama/SKU-nya mengandung "NS40" |
| 3.3 | Filter kategori | GET `/api/products?category=Kering` | Hanya produk kategori Kering |
| 3.4 | Paginasi | GET `/api/products?page=2&per_page=3` | `data.page` = 2, `data.items` 3 produk |
| 3.5 | Detail | GET `/api/products/1` | `200`, produk AKB-NS40-32 |
| 3.6 | Detail tidak ada | GET `/api/products/9999` | `404`, "Produk tidak ditemukan." |
| 3.7 | Tambah | POST `/api/products` dengan produk baru yang valid | `201`, produk tersimpan, `stock` sesuai input |
| 3.8 | SKU duplikat | POST produk dengan `sku` yang sudah ada | `422`, "SKU sudah dipakai produk lain." |
| 3.9 | Kategori salah | POST produk dengan `category: "Lithium"` | `422`, ada `errors.category` |
| 3.10 | Harga negatif | POST produk dengan `price: -1000` | `422`, ada `errors.price` |
| 3.11 | Ubah | PUT `/api/products/{id}` (ubah harga produk dari 3.7) | `200`, harga berubah |
| 3.12 | Ubah tidak ada | PUT `/api/products/9999` | `404` |
| 3.13 | Hapus produk baru | DELETE `/api/products/{id}` (produk dari 3.7) | `200`, "Produk berhasil dihapus."; GET produk itu lagi → `404` |
| 3.14 | Hapus produk bertransaksi | DELETE `/api/products/1` | `409`, pesan produk sudah memiliki transaksi/order |
| 3.15 | Hapus tidak ada | DELETE `/api/products/9999` | `404` |

## 4. Transaksi Stok

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 4.1 | Stok masuk | POST `/api/stock-transactions` `{product_id: 1, type: "in", qty: 5}` | `201`; stok produk 1 bertambah 5 (cek GET `/api/products/1`) |
| 4.2 | Stok keluar | POST `{product_id: 1, type: "out", qty: 2}` | `201`; stok produk 1 berkurang 2 |
| 4.3 | Keluar melebihi stok | POST `{product_id: 8, type: "out", qty: 999}` (stok produk 8 = 3) | `422`, "Stok tidak mencukupi. Stok saat ini: 3."; stok produk 8 tetap 3 |
| 4.4 | Qty nol | POST `{product_id: 1, type: "in", qty: 0}` | `422`, ada `errors.qty` |
| 4.5 | Qty negatif | POST `{product_id: 1, type: "in", qty: -5}` | `422` |
| 4.6 | Type salah | POST `{product_id: 1, type: "move", qty: 1}` | `422`, ada `errors.type` |
| 4.7 | Produk tidak ada | POST `{product_id: 9999, type: "in", qty: 1}` | `422`, "Produk tidak ditemukan." |
| 4.8 | Riwayat | GET `/api/stock-transactions?product_id=1` | Hanya transaksi produk 1, urut terbaru dulu |
| 4.9 | Atomisitas | Lakukan 4.3, lalu GET `/api/stock-transactions` | Tidak ada baris transaksi baru dari percobaan gagal (stok & riwayat konsisten) |

## 5. Order Produksi

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 5.1 | Buat order | POST `/api/production-orders` `{product_id: 2, qty: 10}` | `201`; `order_no` format `PO-YYYYMMDD-XXXX`; `status` = `PENDING` |
| 5.2 | List + filter | GET `/api/production-orders?status=PENDING` | Hanya order berstatus PENDING |
| 5.3 | Maju status | PUT `/api/production-orders/{id}/status` `{"status":"ON_PROCESS"}` pada order PENDING dari 5.1 | `200`, `status` = `ON_PROCESS`, `started_at` terisi |
| 5.4 | Selesaikan | PUT status `{"status":"DONE"}` pada order dari 5.3 | `200`, `status` = `DONE`, `finished_at` terisi |
| 5.5 | Loncat status | Buat order baru, langsung PUT `{"status":"DONE"}` | `422`, pesan transisi tidak diizinkan |
| 5.6 | Mundur status | PUT `{"status":"ON_PROCESS"}` pada order yang sudah DONE | `422` (validasi `in_list` juga menolak status PENDING) |
| 5.7 | Order tidak ada | PUT `/api/production-orders/9999/status` `{"status":"DONE"}` | `404` |
| 5.8 | Qty nol | POST order dengan `qty: 0` | `422` |
| 5.9 | Produk tidak ada | POST order dengan `product_id: 9999` | `422`, "Produk tidak ditemukan." |

## 6. Alert Stok Menipis

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 6.1 | Happy path | GET `/api/alerts/low-stock` | `200`; `data.count` = 4; semua item punya `stock <= min_stock` |
| 6.2 | Setelah restock | POST transaksi `in` untuk produk 8 (+20), lalu GET `/api/alerts/low-stock` | `data.count` berkurang (produk 8 hilang dari daftar) |

## 7. Frontend

| # | Kasus | Langkah | Hasil yang diharapkan |
|---|-------|---------|------------------------|
| 7.1 | Build | `cd frontend && npm run build` | Selesai tanpa error (`tsc` + `vite build`) |
| 7.2 | Login salah | Buka `http://localhost:5173`, login dengan password salah | Pesan error tampil, tetap di halaman login |
| 7.3 | Login benar | Login `admin@demo.local` / `demo1234` | Masuk ke Dashboard, 4 kartu statistik terisi |
| 7.4 | Token kedaluwarsa | Hapus `bsm_token` di localStorage (DevTools → Application), refresh | Kembali ke halaman login |
| 7.5 | Produk | Menu Produk → cari "Kering" → tambah produk baru via modal → ubah → hapus | Tabel berubah sesuai aksi; hapus produk bertransaksi ditolak dengan pesan |
| 7.6 | Transaksi | Menu Transaksi → catat stok keluar melebihi stok | Pesan error tampil, stok tidak berubah |
| 7.7 | Order | Menu Order → buat order → "Mulai Proses" → "Selesaikan" | Status berubah berurutan; tombol aksi hilang setelah DONE |
| 7.8 | API mati | Matikan backend (`Ctrl+C` di `php spark serve`), refresh frontend | Pesan "Tidak bisa terhubung ke server API" tampil (bukan halaman kosong) |
