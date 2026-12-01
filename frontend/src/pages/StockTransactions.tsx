import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  api,
  ApiError,
  type Paged,
  type Product,
  type StockTransaction,
} from '../lib/api';
import { formatDateTime, formatNumber } from '../lib/format';
import { TransactionTypeBadge } from '../components/Badge';

export default function StockTransactions() {
  const [products, setProducts] = useState<Product[]>([]);
  const [history, setHistory] = useState<Paged<StockTransaction> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [productId, setProductId] = useState('');
  const [type, setType] = useState<'in' | 'out'>('in');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [filterProduct, setFilterProduct] = useState('');
  const [page, setPage] = useState(1);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.listTransactions({
        product_id: filterProduct ? Number(filterProduct) : undefined,
        page,
        per_page: 10,
      });
      setHistory(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat riwayat transaksi.');
    } finally {
      setLoading(false);
    }
  }, [filterProduct, page]);

  useEffect(() => {
    api
      .listProducts({ per_page: 100 })
      .then((result) => setProducts(result.items))
      .catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setNotice('');

    const qtyNum = Number(qty);
    if (!productId) {
      setFormError('Pilih produk dulu.');
      return;
    }
    if (!Number.isInteger(qtyNum) || qtyNum <= 0) {
      setFormError('Jumlah harus bilangan bulat lebih dari 0.');
      return;
    }

    setSaving(true);
    try {
      const result = await api.createTransaction({
        product_id: Number(productId),
        type,
        qty: qtyNum,
        note: note.trim() || undefined,
      });
      setNotice(
        `Transaksi berhasil dicatat. Stok ${result.product.name} sekarang ${formatNumber(result.product.stock)} unit.`,
      );
      setQty('');
      setNote('');
      setPage(1);
      void loadHistory();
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

  const totalPages = history ? Math.max(1, Math.ceil(history.total / history.per_page)) : 1;

  return (
    <div className="space-y-6">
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

      {/* Form transaksi */}
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">Catat Transaksi Stok</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{formError}</div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Produk *</span>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
              >
                <option value="">— Pilih produk —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — stok {formatNumber(p.stock)}
                  </option>
                ))}
              </select>
            </label>

            <fieldset>
              <legend className="mb-1 block text-sm font-medium text-slate-700">Jenis *</legend>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setType('in')}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${
                    type === 'in'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-300 text-slate-600'
                  }`}
                >
                  Stok Masuk
                </button>
                <button
                  type="button"
                  onClick={() => setType('out')}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${
                    type === 'out'
                      ? 'border-rose-500 bg-rose-50 text-rose-700'
                      : 'border-slate-300 text-slate-600'
                  }`}
                >
                  Stok Keluar
                </button>
              </div>
            </fieldset>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Jumlah (unit) *</span>
              <input
                required
                type="number"
                min={1}
                step={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                placeholder="10"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Catatan</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={255}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
                placeholder="cth. Terima dari lini produksi"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
            >
              {saving ? 'Menyimpan…' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </section>

      {/* Riwayat */}
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">Riwayat Transaksi</h2>
          <select
            value={filterProduct}
            onChange={(e) => {
              setFilterProduct(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
            aria-label="Filter produk"
          >
            <option value="">Semua produk</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <div className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        ) : loading ? (
          <p className="text-sm text-slate-500">Memuat riwayat…</p>
        ) : !history || history.items.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada transaksi.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Waktu</th>
                    <th className="py-2 pr-3 font-semibold">Produk</th>
                    <th className="py-2 pr-3 font-semibold">Jenis</th>
                    <th className="py-2 pr-3 text-right font-semibold">Jumlah</th>
                    <th className="py-2 font-semibold">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {history.items.map((t) => (
                    <tr key={t.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-2.5 pr-3 text-slate-600">{formatDateTime(t.created_at)}</td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900">
                          {t.product_name ?? `#${t.product_id}`}
                        </p>
                        <p className="font-mono text-xs text-slate-400">{t.sku ?? ''}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <TransactionTypeBadge type={t.type} />
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold tabular-nums text-slate-900">
                        {t.type === 'in' ? '+' : '-'}
                        {formatNumber(t.qty)}
                      </td>
                      <td className="py-2.5 text-slate-600">{t.note ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <p>
                Menampilkan {history.items.length} dari {formatNumber(history.total)} transaksi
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
          </>
        )}
      </section>
    </div>
  );
}
