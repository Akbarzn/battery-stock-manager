# Mode Demo — Battery Stock Manager

Mode demo membuat frontend sepenuhnya interaktif **tanpa backend hidup**,
untuk showcase / deploy demo (mis. Vercel) dan screenshot. Semua data
adalah **data contoh** dan selalu berlabel demikian di aplikasi.

## Kapan mode demo aktif

Pemilihan adapter ada di `frontend/src/lib/api.ts` (`isDemoMode`):

| Kondisi | Adapter |
| ------- | ------- |
| `VITE_DEMO_MODE=true` | Mock (`src/lib/mockApi.ts`) |
| `VITE_API_URL` **tidak diisi** | Mock (`src/lib/mockApi.ts`) |
| `VITE_API_URL` diisi (dan `VITE_DEMO_MODE` bukan `true`) | Fetch asli ke backend CI4 |

Artinya: deploy ke Vercel **tanpa** mengatur `VITE_API_URL` otomatis
menjalankan mode demo — tidak perlu konfigurasi tambahan.

> **Penting (cara kerja Vite):** nilai `import.meta.env` dibekukan
> (*baked*) saat `npm run build`, bukan saat `npm run preview` atau
> saat server berjalan. Jadi atur env **sebelum build**. Di Vercel,
> atur `VITE_DEMO_MODE=true` (atau kosongkan `VITE_API_URL`) di
> Project Settings → Environment Variables, lalu deploy ulang.

## Menjalankan

```bash
cd frontend
npm install

# Mode demo (tanpa backend)
VITE_DEMO_MODE=true npm run dev        # http://localhost:5173

# Mode API asli (butuh backend jalan, lihat README.md)
VITE_API_URL=http://localhost:8080/api npm run dev
```

Build + pratinjau hasil build dalam mode demo:

```bash
VITE_DEMO_MODE=true npm run build
npm run preview                         # http://localhost:4173
```

Login demo: `admin@demo.local` / `demo1234` (sama seperti akun seeder
backend).

## Yang dilakukan mock (`src/lib/mockApi.ts`)

- Data seed **sama** seperti backend seeder: 10 produk baterai generik,
  8 contoh transaksi stok, 4 contoh order produksi, akun admin demo.
- Operasi yang sama seperti API asli (`docs/API.md`): login (hanya
  akun demo, token JWT palsu), dashboard stats, CRUD produk, transaksi
  stok, order produksi, low-stock alerts.
- Aturan bisnis yang sama: produk bertransaksi tidak bisa dihapus
  (`409`), stok keluar tidak boleh melebihi stok (`422`), status order
  berurutan `PENDING → ON_PROCESS → DONE` (loncat/mundur ditolak `422`).
- Latensi simulasi ±300 ms per operasi, supaya terasa seperti memanggil
  API sungguhan.
- Perubahan CRUD disimpan di `localStorage` (key `bsm-demo-v1`) supaya
  bertahan saat reload. Tombol **Reset data demo** ada di banner
  Dashboard — mengembalikan data ke kondisi awal.

## Penanda demo di UI

- Banner amber di atas Dashboard: **"Mode Demo — data contoh, tanpa
  server"** (selalu terlihat selama mode demo aktif).
- Catatan kecil di halaman Login saat mode demo aktif.
- Footer aplikasi sudah menulis "data contoh, bukan data perusahaan".

## Batasan mode demo

- **Bukan server asli.** Tidak ada database, tidak ada autentikasi
  sungguhan — token JWT-nya palsu (tidak ditandatangani) dan hanya
  dipakai di browser. Jangan jadikan mode demo sebagai pengganti backend
  untuk pemakaian nyata.
- Data hanya ada di browser pengunjung (localStorage). Buka di browser
  lain / hapus data situs → data kembali ke seed awal.
- Pesan error validasi memakai kalimat Indonesia yang maknanya sama
  dengan aturan backend; kalimat persis dari backend (pesan bawaan
  CodeIgniter) bisa berbeda karena backend belum pernah dijalankan di
  mesin ini.
- Jalur fetch asli (`apiFetch` di `src/lib/api.ts`) **tidak diubah** —
  mode API asli berperilaku persis seperti sebelum mode demo ditambahkan.
