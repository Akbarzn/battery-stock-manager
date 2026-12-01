import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { ApiError, isDemoMode } from '../lib/api';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@demo.local');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Terjadi kesalahan. Coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-amber-500 text-2xl font-bold text-slate-900">
            B
          </div>
          <h1 className="text-2xl font-bold text-white">Battery Stock Manager</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sistem internal stok &amp; produksi baterai
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white p-6 shadow-xl"
        >
          <h2 className="mb-4 text-lg font-bold text-slate-900">Masuk</h2>

          {error ? (
            <div className="mb-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <label className="mb-4 block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              placeholder="admin@demo.local"
              autoComplete="email"
            />
          </label>

          <label className="mb-5 block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-900 transition-colors hover:bg-amber-400 disabled:opacity-60"
          >
            {loading ? 'Memproses…' : 'Masuk'}
          </button>
        </form>

        <div className="mt-4 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-slate-300">
          <p className="font-semibold text-white">Akun demo</p>
          <p className="mt-1">
            Email: <code className="text-amber-400">admin@demo.local</code>
            <br />
            Password: <code className="text-amber-400">demo1234</code>
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Akun ini hanya untuk demo. Jangan dipakai di luar demo.
          </p>
        </div>

        {isDemoMode ? (
          <p className="mt-3 text-center text-xs text-amber-400">
            Mode Demo aktif — login memakai data contoh di browser, tanpa server.
          </p>
        ) : null}
      </div>
    </div>
  );
}
