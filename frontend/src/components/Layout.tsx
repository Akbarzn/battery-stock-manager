import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

export type PageKey = 'dashboard' | 'products' | 'transactions' | 'orders';

const NAV_ITEMS: { key: PageKey; label: string; icon: string }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: '▦' },
  { key: 'products', label: 'Produk', icon: '▤' },
  { key: 'transactions', label: 'Transaksi Stok', icon: '⇄' },
  { key: 'orders', label: 'Order Produksi', icon: '⚙' },
];

const PAGE_TITLES: Record<PageKey, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Ringkasan stok, produksi, dan peringatan stok menipis.',
  },
  products: {
    title: 'Produk',
    subtitle: 'Kelola katalog baterai: tambah, ubah, dan hapus produk.',
  },
  transactions: {
    title: 'Transaksi Stok',
    subtitle: 'Catat stok masuk dan stok keluar beserta riwayatnya.',
  },
  orders: {
    title: 'Order Produksi',
    subtitle: 'Pantau order produksi dari PENDING sampai DONE.',
  },
};

interface LayoutProps {
  page: PageKey;
  onNavigate: (page: PageKey) => void;
  children: ReactNode;
}

export default function Layout({ page, onNavigate, children }: LayoutProps) {
  const { user, logout } = useAuth();
  const { title, subtitle } = PAGE_TITLES[page];

  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 text-slate-200 md:flex">
        <div className="px-5 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500 text-xl font-bold text-slate-900">
              B
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-white">
                Battery Stock
              </p>
              <p className="text-xs text-slate-400">Manager · Internal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                page === item.key
                  ? 'bg-amber-500 text-slate-900'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="border-t border-slate-800 px-5 py-4">
          <p className="truncate text-sm font-medium text-white">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            Keluar
          </button>
        </div>
      </aside>

      {/* Konten */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header mobile */}
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <p className="font-bold text-slate-900">Battery Stock Manager</p>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700"
          >
            Keluar
          </button>
        </header>

        {/* Navigasi mobile */}
        <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${
                page === item.key
                  ? 'bg-amber-500 text-slate-900'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
          {children}
        </main>

        <footer className="px-6 pb-6 text-center text-xs text-slate-400">
          Battery Stock Manager — aplikasi demo portofolio (data contoh, bukan data perusahaan).
        </footer>
      </div>
    </div>
  );
}
