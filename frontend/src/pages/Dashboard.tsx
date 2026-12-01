import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, isDemoMode, resetDemoData, type DashboardStats } from '../lib/api';
import { formatDateTime, formatNumber } from '../lib/format';
import StatCard from '../components/StatCard';
import { Badge, TransactionTypeBadge } from '../components/Badge';

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await api.dashboardStats());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal memuat dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleResetDemo() {
    resetDemoData();
    setNotice('Data demo dikembalikan ke kondisi awal.');
    await load();
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Memuat dashboard…</p>;
  }

  if (error || !stats) {
    return (
      <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
        {error || 'Gagal memuat dashboard.'}
      </div>
    );
  }

  const maxCategoryStock = Math.max(
    1,
    ...stats.stock_by_category.map((c) => c.total_stock),
  );

  return (
    <div className="space-y-6">
      {/* Banner mode demo — selalu terlihat selama mode demo aktif */}
      {isDemoMode ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>
            <strong>Mode Demo</strong> — data contoh, tanpa server. Perubahan
            tersimpan di browser ini saja.
          </p>
          <button
            type="button"
            onClick={() => void handleResetDemo()}
            className="shrink-0 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
          >
            Reset data demo
          </button>
        </div>
      ) : null}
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

      {/* Kartu statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Produk"
          value={formatNumber(stats.total_products)}
          sub="Jenis baterai terdaftar"
          accent="sky"
        />
        <StatCard
          label="Total Stok"
          value={formatNumber(stats.total_stock)}
          sub="Unit di gudang"
          accent="emerald"
        />
        <StatCard
          label="Stok Menipis"
          value={formatNumber(stats.low_stock_count)}
          sub="Produk di bawah batas minimum"
          accent="rose"
        />
        <StatCard
          label="Order Aktif"
          value={formatNumber(stats.active_orders)}
          sub="Order belum selesai"
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Stok per kategori — bar sederhana (CSS) */}
        <section className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-900">Stok per Kategori</h2>
          {stats.stock_by_category.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada data stok.</p>
          ) : (
            <ul className="space-y-4">
              {stats.stock_by_category.map((row) => (
                <li key={row.category}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{row.category}</span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {formatNumber(row.total_stock)} unit
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${Math.round((row.total_stock / maxCategoryStock) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Stok menipis */}
        <section className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-bold text-slate-900">Stok Menipis</h2>
          {stats.low_stock_products.length === 0 ? (
            <p className="text-sm text-slate-500">
              Semua stok masih di atas batas minimum. Bagus!
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.low_stock_products.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.sku}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm tabular-nums text-slate-700">
                      {formatNumber(p.stock)} / {formatNumber(p.min_stock)}
                    </span>
                    <Badge tone="rose">Menipis</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Transaksi terakhir */}
      <section className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">Transaksi Terakhir</h2>
        {stats.recent_transactions.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada transaksi.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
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
                {stats.recent_transactions.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 pr-3 text-slate-600">{formatDateTime(t.created_at)}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {t.product_name ?? `#${t.product_id}`}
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
        )}
      </section>
    </div>
  );
}
