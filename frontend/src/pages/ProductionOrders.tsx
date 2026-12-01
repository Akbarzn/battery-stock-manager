import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  api,
  ApiError,
  type OrderStatus,
  type Paged,
  type Product,
  type ProductionOrder,
} from '../lib/api';
import { formatDateTime, formatNumber } from '../lib/format';
import { OrderStatusBadge } from '../components/Badge';

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Semua status' },
  { value: 'PENDING', label: 'Menunggu' },
  { value: 'ON_PROCESS', label: 'Diproses' },
  { value: 'DONE', label: 'Selesai' },
];

export default function ProductionOrders() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Paged<ProductionOrder> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api.listOrders({
        status: statusFilter || undefined,
        page,
        per_page: 10,
      });
      setOrders(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat order produksi.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    api
      .listProducts({ per_page: 100 })
      .then((result) => setProducts(result.items))
      .catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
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
      const order = await api.createOrder({ product_id: Number(productId), qty: qtyNum });
      setNotice(`Order ${order.order_no} berhasil dibuat (status Menunggu).`);
      setQty('');
      setPage(1);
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

  async function handleStatus(order: ProductionOrder, next: 'ON_PROCESS' | 'DONE') {
    setBusyId(order.id);
    setError('');
    setNotice('');
    try {
      const updated = await api.updateOrderStatus(order.id, next);
      setNotice(
        `Order ${updated.order_no} berubah menjadi ${
          next === 'ON_PROCESS' ? 'Diproses' : 'Selesai'
        }.`,
      );
      void load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal mengubah status order.');
    } finally {
      setBusyId(null);
    }
  }

  const totalPages = orders ? Math.max(1, Math.ceil(orders.total / orders.per_page)) : 1;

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
      {error ? (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      {/* Form buat order */}
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">Buat Order Produksi</h2>
        <form onSubmit={handleCreate} className="flex flex-col gap-3 md:flex-row md:items-end">
          {formError ? (
            <div className="w-full rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 md:col-span-3">
              {formError}
            </div>
          ) : null}

          <label className="block flex-1">
            <span className="mb-1 block text-sm font-medium text-slate-700">Produk *</span>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
            >
              <option value="">— Pilih produk —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block w-full md:w-40">
            <span className="mb-1 block text-sm font-medium text-slate-700">Jumlah (unit) *</span>
            <input
              required
              type="number"
              min={1}
              step={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
              placeholder="50"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-900 hover:bg-amber-400 disabled:opacity-60"
          >
            {saving ? 'Menyimpan…' : 'Buat Order'}
          </button>
        </form>
        <p className="mt-3 text-xs text-slate-400">
          Nomor order dibuat otomatis (PO-YYYYMMDD-XXXX), status awal Menunggu. Alur status:
          Menunggu → Diproses → Selesai.
        </p>
      </section>

      {/* Tabel order */}
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">Daftar Order</h2>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
            aria-label="Filter status"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Memuat order…</p>
        ) : !orders || orders.items.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada order produksi.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
                    <th className="py-2 pr-3 font-semibold">No. Order</th>
                    <th className="py-2 pr-3 font-semibold">Produk</th>
                    <th className="py-2 pr-3 text-right font-semibold">Jumlah</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 font-semibold">Dibuat</th>
                    <th className="py-2 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.items.map((o: ProductionOrder) => (
                    <tr key={o.id} className="border-b border-slate-100 last:border-0">
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-slate-900">
                        {o.order_no}
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900">
                          {o.product_name ?? `#${o.product_id}`}
                        </p>
                        <p className="font-mono text-xs text-slate-400">{o.sku ?? ''}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-bold tabular-nums text-slate-900">
                        {formatNumber(o.qty)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <OrderStatusBadge status={o.status as OrderStatus} />
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">{formatDateTime(o.created_at)}</td>
                      <td className="py-2.5 text-right">
                        {o.status === 'PENDING' ? (
                          <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => handleStatus(o, 'ON_PROCESS')}
                            className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-200 disabled:opacity-60"
                          >
                            Mulai Proses
                          </button>
                        ) : o.status === 'ON_PROCESS' ? (
                          <button
                            type="button"
                            disabled={busyId === o.id}
                            onClick={() => handleStatus(o, 'DONE')}
                            className="rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-200 disabled:opacity-60"
                          >
                            Selesaikan
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <p>
                Menampilkan {orders.items.length} dari {formatNumber(orders.total)} order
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
