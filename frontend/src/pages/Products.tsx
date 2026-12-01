import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  api,
  ApiError,
  type Paged,
  type Product,
  type ProductCategory,
  type ProductInput,
} from '../lib/api';
import { formatNumber, formatRupiah } from '../lib/format';
import Modal from '../components/Modal';
import { Badge } from '../components/Badge';

interface ProductFormState {
  sku: string;
  name: string;
  category: ProductCategory;
  voltage: string;
  capacity_ah: string;
  price: string;
  stock: string;
  min_stock: string;
}

const EMPTY_FORM: ProductFormState = {
  sku: '',
  name: '',
  category: 'Basah',
  voltage: '12',
  capacity_ah: '45',
  price: '',
  stock: '0',
  min_stock: '10',
};

function toForm(p: Product): ProductFormState {
  return {
    sku: p.sku,
    name: p.name,
    category: p.category,
    voltage: String(p.voltage),
    capacity_ah: String(p.capacity_ah),
    price: String(p.price),
    stock: String(p.stock),
    min_stock: String(p.min_stock),
  };
}

export default function Products() {
  const [data, setData] = useState<Paged<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState<
    { mode: 'add' } | { mode: 'edit'; product: Product } | null
  >(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce pencarian 400ms.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(searchInput);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.listProducts({
        q: debouncedQ || undefined,
        category: category || undefined,
        page,
        per_page: 10,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat produk.');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, category, page]);

  useEffect(() => {
    void load();
  }, [load]);

  function openAdd() {
    setForm(EMPTY_FORM);
    setFormError('');
    setModal({ mode: 'add' });
  }

  function openEdit(product: Product) {
    setForm(toForm(product));
    setFormError('');
    setModal({ mode: 'edit', product });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!modal) return;

    const input: ProductInput = {
      sku: form.sku.trim(),
      name: form.name.trim(),
      category: form.category,
      voltage: Number(form.voltage),
      capacity_ah: Number(form.capacity_ah),
      price: Number(form.price),
      stock: Number(form.stock),
      min_stock: Number(form.min_stock),
    };

    if (
      !input.sku ||
      !input.name ||
      !Number.isFinite(input.voltage) ||
      !Number.isFinite(input.capacity_ah) ||
      !Number.isFinite(input.price) ||
      !Number.isInteger(input.stock) ||
      !Number.isInteger(input.min_stock) ||
      input.voltage <= 0 ||
      input.capacity_ah <= 0 ||
      input.price < 0 ||
      input.stock < 0 ||
      input.min_stock < 0
    ) {
      setFormError('Periksa kembali isian: semua angka harus valid dan tidak negatif.');
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      if (modal.mode === 'add') {
        await api.createProduct(input);
        setNotice('Produk berhasil ditambahkan.');
      } else {
        await api.updateProduct(modal.product.id, input);
        setNotice('Produk berhasil diubah.');
      }
      setModal(null);
      void load();
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldErrors = err.errors ? Object.values(err.errors).join(' ') : '';
        setFormError(fieldErrors || err.message);
      } else {
        setFormError('Terjadi kesalahan. Coba lagi.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteProduct(deleteTarget.id);
      setNotice('Produk berhasil dihapus.');
      setDeleteTarget(null);
      void load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menghapus produk.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.per_page)) : 1;

  return (
    <div className="space-y-4">
      {notice ? (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
          <button
            type="button"
            className="float-right font-bold"
            onClick={() => setNotice('')}
            aria-label="Tutup pemberitahuan"
          >
            ×
          </button>
        </div>
      ) : null}
      {error ? (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      {/* Filter & aksi */}
      <div className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari nama atau SKU…"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200 sm:flex-1"
        />
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
          aria-label="Filter kategori"
        >
          <option value="">Semua kategori</option>
          <option value="Basah">Basah</option>
          <option value="Kering">Kering</option>
          <option value="Hybrid">Hybrid</option>
        </select>
        <button
          type="button"
          onClick={openAdd}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-900 hover:bg-amber-400"
        >
          + Tambah Produk
        </button>
      </div>

      {/* Tabel */}
      <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
        {loading ? (
          <p className="p-5 text-sm text-slate-500">Memuat produk…</p>
        ) : !data || data.items.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Tidak ada produk yang cocok.</p>
        ) : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Kategori</th>
                <th className="px-4 py-3 text-right font-semibold">Harga</th>
                <th className="px-4 py-3 text-right font-semibold">Stok</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => {
                const low = p.stock <= p.min_stock;
                return (
                  <tr key={p.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.sku}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-400">
                        {formatNumber(p.voltage)}V · {formatNumber(p.capacity_ah)}Ah
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="slate">{p.category}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-900">
                      {formatRupiah(p.price)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`font-bold tabular-nums ${
                          low ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {formatNumber(p.stock)}
                      </span>
                      <span className="text-xs text-slate-400"> / min {formatNumber(p.min_stock)}</span>
                      {low ? (
                        <span className="ml-2">
                          <Badge tone="rose">Menipis</Badge>
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="mr-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Paginasi */}
      {data ? (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <p>
            Menampilkan {data.items.length} dari {formatNumber(data.total)} produk
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              ← Sebelumnya
            </button>
            <span className="px-2 py-1.5 tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Berikutnya →
            </button>
          </div>
        </div>
      ) : null}

      {/* Modal tambah / ubah */}
      {modal ? (
        <Modal
          title={modal.mode === 'add' ? 'Tambah Produk' : 'Ubah Produk'}
          onClose={() => setModal(null)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError ? (
              <div className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {formError}
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">SKU *</span>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                  placeholder="AKB-NS40-32"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Kategori *</span>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ProductCategory })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                >
                  <option value="Basah">Basah</option>
                  <option value="Kering">Kering</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Nama produk *</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                placeholder="Aki Basah NS40 12V 32Ah"
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Tegangan (V) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.1"
                  value={form.voltage}
                  onChange={(e) => setForm({ ...form, voltage: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Kapasitas (Ah) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  step="0.1"
                  value={form.capacity_ah}
                  onChange={(e) => setForm({ ...form, capacity_ah: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Harga (Rp) *</span>
                <input
                  required
                  type="number"
                  min={0}
                  step={1000}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-slate-700">Stok minimum *</span>
                <input
                  required
                  type="number"
                  min={0}
                  step={1}
                  value={form.min_stock}
                  onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">
                Stok awal * <span className="font-normal text-slate-400">(hanya saat tambah produk)</span>
              </span>
              <input
                required
                type="number"
                min={0}
                step={1}
                value={form.stock}
                disabled={modal.mode === 'edit'}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500 disabled:bg-slate-100"
              />
              {modal.mode === 'edit' ? (
                <span className="mt-1 block text-xs text-slate-400">
                  Stok tidak diubah di sini — gunakan menu Transaksi Stok.
                </span>
              ) : null}
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
              >
                {saving ? 'Menyimpan…' : 'Simpan'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}

      {/* Modal konfirmasi hapus */}
      {deleteTarget ? (
        <Modal title="Hapus Produk" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm text-slate-700">
            Hapus produk <strong>{deleteTarget.name}</strong> ({deleteTarget.sku})?
            Produk yang sudah punya transaksi atau order tidak bisa dihapus.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-500 disabled:opacity-60"
            >
              {deleting ? 'Menghapus…' : 'Hapus'}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
