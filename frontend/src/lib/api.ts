// ---------------------------------------------------------------------------
// API client — berbicara dengan backend CodeIgniter 4 (REST + JWT).
// Base URL diatur lewat env VITE_API_URL (default: http://localhost:8080/api).
// Token JWT disimpan di localStorage.
//
// Mode demo: bila VITE_DEMO_MODE=true ATAU VITE_API_URL tidak diisi,
// semua panggilan dilayani adapter mock (src/lib/mockApi.ts) dengan data
// contoh di localStorage — tanpa server. Jalur fetch asli di bawah ini
// TIDAK diubah; pemilihan adapter hanya terjadi di objek `api`.
// ---------------------------------------------------------------------------

import { mockApi, resetDemoData as mockResetDemoData } from './mockApi';

/** Mode demo aktif bila VITE_DEMO_MODE=true, atau bila VITE_API_URL tidak diisi. */
export const isDemoMode =
  import.meta.env.VITE_DEMO_MODE === 'true' || !import.meta.env.VITE_API_URL;

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

export type ProductCategory = 'Basah' | 'Kering' | 'Hybrid';

export interface Product {
  id: number;
  sku: string;
  name: string;
  category: ProductCategory;
  voltage: number;
  capacity_ah: number;
  price: number;
  stock: number;
  min_stock: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProductInput {
  sku: string;
  name: string;
  category: ProductCategory;
  voltage: number;
  capacity_ah: number;
  price: number;
  stock: number;
  min_stock: number;
}

export interface StockTransaction {
  id: number;
  product_id: number;
  product_name?: string;
  sku?: string;
  type: 'in' | 'out';
  qty: number;
  note?: string | null;
  created_at?: string;
}

export type OrderStatus = 'PENDING' | 'ON_PROCESS' | 'DONE';

export interface ProductionOrder {
  id: number;
  order_no: string;
  product_id: number;
  product_name?: string;
  sku?: string;
  qty: number;
  status: OrderStatus;
  started_at?: string | null;
  finished_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DashboardStats {
  total_products: number;
  total_stock: number;
  low_stock_count: number;
  active_orders: number;
  low_stock_products: Product[];
  recent_transactions: StockTransaction[];
  stock_by_category: { category: string; total_stock: number }[];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string;
  errors?: Record<string, string>;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;

  constructor(status: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';
const TOKEN_KEY = 'bsm_token';
const USER_KEY = 'bsm_user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuth(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

let onUnauthorized: (() => void) | null = null;

export function setOnUnauthorized(fn: (() => void) | null): void {
  onUnauthorized = fn;
}

/** Beri tahu pendengar (AuthContext) bahwa sesi berakhir — dipakai adapter mock. */
export function notifyUnauthorized(): void {
  onUnauthorized?.();
}

/** Kembalikan data demo ke kondisi awal (hanya berpengaruh di mode demo). */
export function resetDemoData(): void {
  if (isDemoMode) {
    mockResetDemoData();
  }
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string> | undefined) ?? {}),
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, 'Tidak bisa terhubung ke server API. Pastikan backend berjalan.');
  }

  if (res.status === 401) {
    clearAuth();
    onUnauthorized?.();
    throw new ApiError(401, 'Sesi berakhir. Silakan login kembali.');
  }

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    body = null;
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      body?.message ?? `Request gagal (HTTP ${res.status}).`,
      body?.errors,
    );
  }

  return (body as ApiEnvelope<T>).data;
}

export const api = {
  login: (email: string, password: string) =>
    isDemoMode
      ? mockApi.login(email, password)
      : apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }),

  dashboardStats: () =>
    isDemoMode ? mockApi.dashboardStats() : apiFetch<DashboardStats>('/dashboard/stats'),

  lowStock: () =>
    isDemoMode
      ? mockApi.lowStock()
      : apiFetch<{ items: Product[]; count: number }>('/alerts/low-stock'),

  listProducts: (params: { q?: string; category?: string; page?: number; per_page?: number }) =>
    isDemoMode
      ? mockApi.listProducts(params)
      : apiFetch<Paged<Product>>(`/products${buildQuery(params)}`),

  getProduct: (id: number) =>
    isDemoMode ? mockApi.getProduct(id) : apiFetch<Product>(`/products/${id}`),

  createProduct: (data: ProductInput) =>
    isDemoMode
      ? mockApi.createProduct(data)
      : apiFetch<Product>('/products', { method: 'POST', body: JSON.stringify(data) }),

  updateProduct: (id: number, data: ProductInput) =>
    isDemoMode
      ? mockApi.updateProduct(id, data)
      : apiFetch<Product>(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteProduct: (id: number) =>
    isDemoMode
      ? mockApi.deleteProduct(id)
      : apiFetch<null>(`/products/${id}`, { method: 'DELETE' }),

  listTransactions: (params: { product_id?: number; page?: number; per_page?: number }) =>
    isDemoMode
      ? mockApi.listTransactions(params)
      : apiFetch<Paged<StockTransaction>>(`/stock-transactions${buildQuery(params)}`),

  createTransaction: (data: { product_id: number; type: 'in' | 'out'; qty: number; note?: string }) =>
    isDemoMode
      ? mockApi.createTransaction(data)
      : apiFetch<{ transaction: StockTransaction; product: Product }>('/stock-transactions', {
          method: 'POST',
          body: JSON.stringify(data),
        }),

  listOrders: (params: { status?: string; page?: number; per_page?: number }) =>
    isDemoMode
      ? mockApi.listOrders(params)
      : apiFetch<Paged<ProductionOrder>>(`/production-orders${buildQuery(params)}`),

  createOrder: (data: { product_id: number; qty: number }) =>
    isDemoMode
      ? mockApi.createOrder(data)
      : apiFetch<ProductionOrder>('/production-orders', {
          method: 'POST',
          body: JSON.stringify(data),
        }),

  updateOrderStatus: (id: number, status: 'ON_PROCESS' | 'DONE') =>
    isDemoMode
      ? mockApi.updateOrderStatus(id, status)
      : apiFetch<ProductionOrder>(`/production-orders/${id}/status`, {
          method: 'PUT',
          body: JSON.stringify({ status }),
        }),
};
