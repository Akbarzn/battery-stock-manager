// ---------------------------------------------------------------------------
// Mock API — adapter demo yang meniru backend CodeIgniter 4 tanpa server.
// Dipakai saat mode demo aktif (lihat isDemoMode di api.ts).
//
// Data seed SAMA seperti backend seeder (10 produk baterai generik,
// contoh transaksi stok, contoh order produksi, akun admin@demo.local).
// Aturan bisnis disamakan dengan API asli (lihat docs/API.md):
// login hanya akun demo, produk bertransaksi tidak bisa dihapus (409),
// stok keluar tidak boleh melebihi stok, status order berurutan
// PENDING → ON_PROCESS → DONE.
//
// Perubahan CRUD disimpan di localStorage (key 'bsm-demo-v1') supaya
// bertahan saat reload; resetDemoData() mengembalikan data awal.
// Semua data di sini adalah DATA CONTOH — bukan data perusahaan.
// ---------------------------------------------------------------------------

import {
  ApiError,
  clearAuth,
  getToken,
  notifyUnauthorized,
  type AuthUser,
  type DashboardStats,
  type OrderStatus,
  type Paged,
  type Product,
  type ProductCategory,
  type ProductInput,
  type ProductionOrder,
  type StockTransaction,
} from './api';

const STORAGE_KEY = 'bsm-demo-v1';
const DEMO_EMAIL = 'admin@demo.local';
const DEMO_PASSWORD = 'demo1234';
const DEMO_USER: AuthUser = { id: 1, name: 'Admin Demo', email: DEMO_EMAIL, role: 'admin' };
const LATENCY_MS = 300;

interface DemoState {
  products: Product[];
  transactions: StockTransaction[];
  orders: ProductionOrder[];
  nextProductId: number;
  nextTransactionId: number;
  nextOrderId: number;
}

// --- Helper tanggal (format sama seperti backend: 'YYYY-MM-DD HH:mm:ss') ---

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function sqlDateTime(d: Date): string {
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

function daysAgo(days: number, time = '09:00:00'): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const [h, m, s] = time.split(':').map(Number);
  d.setHours(h, m, s, 0);
  return sqlDateTime(d);
}

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

// --- Data seed (sama seperti backend/Seeds) ---

function seedProducts(now: string): Product[] {
  const rows: Array<Omit<Product, 'id' | 'created_at' | 'updated_at'>> = [
    { sku: 'AKB-NS40-32', name: 'Aki Basah NS40 12V 32Ah', category: 'Basah', voltage: 12, capacity_ah: 32, price: 485000, stock: 24, min_stock: 10 },
    { sku: 'AKB-NS40Z-35', name: 'Aki Basah NS40Z 12V 35Ah', category: 'Basah', voltage: 12, capacity_ah: 35, price: 520000, stock: 18, min_stock: 10 },
    { sku: 'AKB-N50-50', name: 'Aki Basah N50 12V 50Ah', category: 'Basah', voltage: 12, capacity_ah: 50, price: 685000, stock: 12, min_stock: 8 },
    { sku: 'AKB-N70-65', name: 'Aki Basah N70 12V 65Ah', category: 'Basah', voltage: 12, capacity_ah: 65, price: 845000, stock: 8, min_stock: 8 },
    { sku: 'AKB-N100-100', name: 'Aki Basah N100 12V 100Ah', category: 'Basah', voltage: 12, capacity_ah: 100, price: 1250000, stock: 5, min_stock: 5 },
    { sku: 'AKB-K45-45', name: 'Aki Kering 12V 45Ah', category: 'Kering', voltage: 12, capacity_ah: 45, price: 725000, stock: 30, min_stock: 10 },
    { sku: 'AKB-K60-60', name: 'Aki Kering 12V 60Ah', category: 'Kering', voltage: 12, capacity_ah: 60, price: 895000, stock: 15, min_stock: 10 },
    { sku: 'AKB-K70-70', name: 'Aki Kering 12V 70Ah', category: 'Kering', voltage: 12, capacity_ah: 70, price: 975000, stock: 3, min_stock: 10 },
    { sku: 'AKB-H60-45', name: 'Aki Hybrid NS60 12V 45Ah', category: 'Hybrid', voltage: 12, capacity_ah: 45, price: 640000, stock: 20, min_stock: 10 },
    { sku: 'AKB-K35-35', name: 'Aki Kering 12V 35Ah', category: 'Kering', voltage: 12, capacity_ah: 35, price: 595000, stock: 9, min_stock: 10 },
  ];
  return rows.map((r, i) => ({ ...r, id: i + 1, created_at: now, updated_at: now }));
}

function seedTransactions(): StockTransaction[] {
  const rows: Array<Omit<StockTransaction, 'id' | 'created_at'> & { days: number; time?: string }> = [
    { product_id: 1, type: 'in', qty: 20, note: 'Terima dari lini produksi', days: 6 },
    { product_id: 6, type: 'in', qty: 25, note: 'Terima dari lini produksi', days: 6 },
    { product_id: 2, type: 'out', qty: 5, note: 'Pengiriman ke distributor', days: 5 },
    { product_id: 8, type: 'out', qty: 12, note: 'Pengiriman ke distributor', days: 4 },
    { product_id: 3, type: 'in', qty: 10, note: 'Terima dari lini produksi', days: 3 },
    { product_id: 1, type: 'out', qty: 8, note: 'Pengiriman ke distributor', days: 2 },
    { product_id: 9, type: 'in', qty: 15, note: 'Terima dari lini produksi', days: 1 },
    { product_id: 5, type: 'out', qty: 3, note: 'Pengiriman ke distributor', days: 1, time: '14:30:00' },
  ];
  return rows.map((r, i) => ({
    id: i + 1,
    product_id: r.product_id,
    type: r.type,
    qty: r.qty,
    note: r.note,
    created_at: daysAgo(r.days, r.time ?? '09:00:00'),
  }));
}

function seedOrders(now: string): ProductionOrder[] {
  const today = todayYmd();
  return [
    {
      id: 1, order_no: `PO-${today}-0001`, product_id: 1, qty: 50, status: 'DONE',
      started_at: daysAgo(5, '08:00:00'), finished_at: daysAgo(4, '16:30:00'),
      created_at: daysAgo(5, '07:30:00'), updated_at: daysAgo(4, '16:30:00'),
    },
    {
      id: 2, order_no: `PO-${today}-0002`, product_id: 6, qty: 40, status: 'ON_PROCESS',
      started_at: daysAgo(1, '08:00:00'), finished_at: null,
      created_at: daysAgo(1, '07:30:00'), updated_at: daysAgo(1, '08:00:00'),
    },
    {
      id: 3, order_no: `PO-${today}-0003`, product_id: 3, qty: 30, status: 'PENDING',
      started_at: null, finished_at: null, created_at: now, updated_at: now,
    },
    {
      id: 4, order_no: `PO-${today}-0004`, product_id: 8, qty: 25, status: 'PENDING',
      started_at: null, finished_at: null, created_at: now, updated_at: now,
    },
  ];
}

function seedState(): DemoState {
  const now = sqlDateTime(new Date());
  return {
    products: seedProducts(now),
    transactions: seedTransactions(),
    orders: seedOrders(now),
    nextProductId: 11,
    nextTransactionId: 9,
    nextOrderId: 5,
  };
}

// --- Penyimpanan (localStorage) ---

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (
        Array.isArray(parsed.products) &&
        Array.isArray(parsed.transactions) &&
        Array.isArray(parsed.orders) &&
        Number.isInteger(parsed.nextProductId) &&
        Number.isInteger(parsed.nextTransactionId) &&
        Number.isInteger(parsed.nextOrderId)
      ) {
        return parsed;
      }
    }
  } catch {
    // Data rusak / tidak bisa dibaca — jatuh ke seed baru di bawah.
  }
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

function saveState(s: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // localStorage penuh/diblokir: aplikasi tetap jalan di memori saja.
  }
}

let state = loadState();

/** Kembalikan data demo ke kondisi awal (dipakai tombol "Reset data demo"). */
export function resetDemoData(): void {
  state = seedState();
  saveState(state);
}

// --- Helper internal ---

function delay(ms = LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Tiru perilaku API asli: tanpa token, sesi dianggap berakhir (401). */
function requireAuth(): void {
  if (!getToken()) {
    clearAuth();
    notifyUnauthorized();
    throw new ApiError(401, 'Sesi berakhir. Silakan login kembali.');
  }
}

function base64url(input: string): string {
  return btoa(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Token JWT palsu (hanya untuk demo — tidak ditandatangani, tidak bisa dipakai ke server asli). */
function fakeJwt(email: string): string {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64url(
    JSON.stringify({
      sub: 1,
      email,
      role: 'admin',
      exp: Math.floor(Date.now() / 1000) + 8 * 3600,
    }),
  );
  return `${header}.${payload}.demo`;
}

function paginate<T>(items: T[], page = 1, perPage = 20): Paged<T> {
  const p = Math.max(1, page || 1);
  const pp = Math.min(100, Math.max(1, perPage || 20));
  const start = (p - 1) * pp;
  return { items: items.slice(start, start + pp), total: items.length, page: p, per_page: pp };
}

function withProduct(t: StockTransaction): StockTransaction {
  const p = state.products.find((x) => x.id === t.product_id);
  return { ...t, product_name: p?.name, sku: p?.sku };
}

function withProductOrder(o: ProductionOrder): ProductionOrder {
  const p = state.products.find((x) => x.id === o.product_id);
  return { ...o, product_name: p?.name, sku: p?.sku };
}

function lowStockProducts(limit = 10): Product[] {
  return state.products
    .filter((p) => p.stock <= p.min_stock)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, limit);
}

function productValidationErrors(data: ProductInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.sku || data.sku.trim() === '') errors.sku = 'SKU wajib diisi.';
  else if (data.sku.length > 30) errors.sku = 'SKU maksimal 30 karakter.';
  if (!data.name || data.name.trim() === '') errors.name = 'Nama produk wajib diisi.';
  else if (data.name.length > 150) errors.name = 'Nama produk maksimal 150 karakter.';
  if (!(['Basah', 'Kering', 'Hybrid'] as string[]).includes(data.category)) {
    errors.category = 'Kategori harus Basah, Kering, atau Hybrid.';
  }
  if (!Number.isFinite(data.voltage) || data.voltage <= 0) {
    errors.voltage = 'Tegangan harus lebih dari 0.';
  }
  if (!Number.isFinite(data.capacity_ah) || data.capacity_ah <= 0) {
    errors.capacity_ah = 'Kapasitas harus lebih dari 0.';
  }
  if (!Number.isFinite(data.price) || data.price < 0) {
    errors.price = 'Harga tidak boleh negatif.';
  }
  if (!Number.isInteger(data.stock) || data.stock < 0) {
    errors.stock = 'Stok harus bilangan bulat tidak negatif.';
  }
  if (!Number.isInteger(data.min_stock) || data.min_stock < 0) {
    errors.min_stock = 'Stok minimum harus bilangan bulat tidak negatif.';
  }
  return errors;
}

function sanitizeProduct(data: ProductInput): Omit<Product, 'id' | 'created_at' | 'updated_at'> {
  return {
    sku: data.sku,
    name: data.name,
    category: data.category as ProductCategory,
    voltage: data.voltage,
    capacity_ah: data.capacity_ah,
    price: data.price,
    stock: Math.trunc(data.stock),
    min_stock: Math.trunc(data.min_stock),
  };
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['ON_PROCESS'],
  ON_PROCESS: ['DONE'],
  DONE: [],
};

function generateOrderNo(): string {
  const today = todayYmd();
  const prefix = `PO-${today}-`;
  const count = state.orders.filter((o) => o.order_no.startsWith(prefix)).length;
  return `PO-${today}-${String(count + 1).padStart(4, '0')}`;
}

// --- Mock API (tanda tangan sama persis dengan `api` di api.ts) ---

export const mockApi = {
  async login(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
    await delay();
    const errors: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Format email tidak valid.';
    if (!password || password.length < 6) errors.password = 'Password minimal 6 karakter.';
    if (Object.keys(errors).length > 0) {
      throw new ApiError(422, 'Data login tidak valid.', errors);
    }
    if (email !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
      throw new ApiError(401, 'Email atau password salah.');
    }
    return { token: fakeJwt(email), user: { ...DEMO_USER } };
  },

  async dashboardStats(): Promise<DashboardStats> {
    await delay();
    requireAuth();
    const lowStock = lowStockProducts(10);
    const byCategory = new Map<string, number>();
    for (const p of state.products) {
      byCategory.set(p.category, (byCategory.get(p.category) ?? 0) + p.stock);
    }
    const recent = [...state.transactions]
      .sort((a, b) =>
        (a.created_at ?? '') === (b.created_at ?? '')
          ? b.id - a.id
          : (b.created_at ?? '').localeCompare(a.created_at ?? ''),
      )
      .slice(0, 5)
      .map(withProduct);
    return {
      total_products: state.products.length,
      total_stock: state.products.reduce((sum, p) => sum + p.stock, 0),
      low_stock_count: state.products.filter((p) => p.stock <= p.min_stock).length,
      active_orders: state.orders.filter((o) => o.status === 'PENDING' || o.status === 'ON_PROCESS').length,
      low_stock_products: lowStock,
      recent_transactions: recent,
      stock_by_category: [...byCategory.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([category, total_stock]) => ({ category, total_stock })),
    };
  },

  async lowStock(): Promise<{ items: Product[]; count: number }> {
    await delay();
    requireAuth();
    return {
      items: lowStockProducts(50),
      count: state.products.filter((p) => p.stock <= p.min_stock).length,
    };
  },

  async listProducts(params: {
    q?: string;
    category?: string;
    page?: number;
    per_page?: number;
  }): Promise<Paged<Product>> {
    await delay();
    requireAuth();
    const q = (params.q ?? '').trim().toLowerCase();
    let items = state.products;
    if (q !== '') {
      items = items.filter(
        (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q),
      );
    }
    if (params.category) {
      items = items.filter((p) => p.category === params.category);
    }
    items = [...items].sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return paginate(items, params.page, params.per_page);
  },

  async getProduct(id: number): Promise<Product> {
    await delay();
    requireAuth();
    const product = state.products.find((p) => p.id === id);
    if (!product) throw new ApiError(404, 'Produk tidak ditemukan.');
    return { ...product };
  },

  async createProduct(data: ProductInput): Promise<Product> {
    await delay();
    requireAuth();
    const errors = productValidationErrors(data);
    if (Object.keys(errors).length > 0) {
      throw new ApiError(422, 'Data produk tidak valid.', errors);
    }
    if (state.products.some((p) => p.sku === data.sku)) {
      throw new ApiError(422, 'SKU sudah dipakai produk lain.', {
        sku: 'SKU sudah dipakai produk lain.',
      });
    }
    const now = sqlDateTime(new Date());
    const product: Product = {
      ...sanitizeProduct(data),
      id: state.nextProductId++,
      created_at: now,
      updated_at: now,
    };
    state.products.push(product);
    saveState(state);
    return { ...product };
  },

  async updateProduct(id: number, data: ProductInput): Promise<Product> {
    await delay();
    requireAuth();
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx < 0) throw new ApiError(404, 'Produk tidak ditemukan.');
    const errors = productValidationErrors(data);
    if (Object.keys(errors).length > 0) {
      throw new ApiError(422, 'Data produk tidak valid.', errors);
    }
    if (state.products.some((p) => p.sku === data.sku && p.id !== id)) {
      throw new ApiError(422, 'SKU sudah dipakai produk lain.', {
        sku: 'SKU sudah dipakai produk lain.',
      });
    }
    const updated: Product = {
      ...state.products[idx],
      ...sanitizeProduct(data),
      updated_at: sqlDateTime(new Date()),
    };
    state.products[idx] = updated;
    saveState(state);
    return { ...updated };
  },

  async deleteProduct(id: number): Promise<null> {
    await delay();
    requireAuth();
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx < 0) throw new ApiError(404, 'Produk tidak ditemukan.');
    const referenced =
      state.transactions.some((t) => t.product_id === id) ||
      state.orders.some((o) => o.product_id === id);
    if (referenced) {
      throw new ApiError(
        409,
        'Produk tidak bisa dihapus karena sudah memiliki transaksi stok atau order produksi.',
      );
    }
    state.products.splice(idx, 1);
    saveState(state);
    return null;
  },

  async listTransactions(params: {
    product_id?: number;
    page?: number;
    per_page?: number;
  }): Promise<Paged<StockTransaction>> {
    await delay();
    requireAuth();
    let items = state.transactions;
    if (params.product_id !== undefined) {
      items = items.filter((t) => t.product_id === params.product_id);
    }
    items = [...items]
      .sort((a, b) =>
        (a.created_at ?? '') === (b.created_at ?? '')
          ? b.id - a.id
          : (b.created_at ?? '').localeCompare(a.created_at ?? ''),
      )
      .map(withProduct);
    return paginate(items, params.page, params.per_page);
  },

  async createTransaction(data: {
    product_id: number;
    type: 'in' | 'out';
    qty: number;
    note?: string;
  }): Promise<{ transaction: StockTransaction; product: Product }> {
    await delay();
    requireAuth();
    const errors: Record<string, string> = {};
    if (!Number.isInteger(data.product_id) || data.product_id <= 0) {
      errors.product_id = 'Produk wajib dipilih.';
    }
    if (data.type !== 'in' && data.type !== 'out') {
      errors.type = 'Jenis transaksi harus in atau out.';
    }
    if (!Number.isInteger(data.qty) || data.qty <= 0) {
      errors.qty = 'Jumlah harus bilangan bulat lebih dari 0.';
    }
    if (data.note !== undefined && data.note.length > 255) {
      errors.note = 'Catatan maksimal 255 karakter.';
    }
    if (Object.keys(errors).length > 0) {
      throw new ApiError(422, 'Data transaksi tidak valid.', errors);
    }
    const product = state.products.find((p) => p.id === data.product_id);
    if (!product) throw new ApiError(422, 'Produk tidak ditemukan.');
    if (data.type === 'out' && data.qty > product.stock) {
      throw new ApiError(422, `Stok tidak mencukupi. Stok saat ini: ${product.stock}.`);
    }
    const transaction: StockTransaction = {
      id: state.nextTransactionId++,
      product_id: data.product_id,
      type: data.type,
      qty: data.qty,
      note: data.note ?? null,
      created_at: sqlDateTime(new Date()),
    };
    product.stock += data.type === 'in' ? data.qty : -data.qty;
    product.updated_at = sqlDateTime(new Date());
    state.transactions.push(transaction);
    saveState(state);
    return { transaction: { ...transaction }, product: { ...product } };
  },

  async listOrders(params: {
    status?: string;
    page?: number;
    per_page?: number;
  }): Promise<Paged<ProductionOrder>> {
    await delay();
    requireAuth();
    let items = state.orders;
    if (params.status) {
      items = items.filter((o) => o.status === params.status);
    }
    items = [...items]
      .sort((a, b) =>
        (a.created_at ?? '') === (b.created_at ?? '')
          ? b.id - a.id
          : (b.created_at ?? '').localeCompare(a.created_at ?? ''),
      )
      .map(withProductOrder);
    return paginate(items, params.page, params.per_page);
  },

  async createOrder(data: { product_id: number; qty: number }): Promise<ProductionOrder> {
    await delay();
    requireAuth();
    const errors: Record<string, string> = {};
    if (!Number.isInteger(data.product_id) || data.product_id <= 0) {
      errors.product_id = 'Produk wajib dipilih.';
    }
    if (!Number.isInteger(data.qty) || data.qty <= 0) {
      errors.qty = 'Jumlah harus bilangan bulat lebih dari 0.';
    }
    if (Object.keys(errors).length > 0) {
      throw new ApiError(422, 'Data order tidak valid.', errors);
    }
    const product = state.products.find((p) => p.id === data.product_id);
    if (!product) throw new ApiError(422, 'Produk tidak ditemukan.');
    const now = sqlDateTime(new Date());
    const order: ProductionOrder = {
      id: state.nextOrderId++,
      order_no: generateOrderNo(),
      product_id: data.product_id,
      qty: data.qty,
      status: 'PENDING',
      started_at: null,
      finished_at: null,
      created_at: now,
      updated_at: now,
    };
    state.orders.push(order);
    saveState(state);
    return { ...order };
  },

  async updateOrderStatus(
    id: number,
    status: 'ON_PROCESS' | 'DONE',
  ): Promise<ProductionOrder> {
    await delay();
    requireAuth();
    if (status !== 'ON_PROCESS' && status !== 'DONE') {
      throw new ApiError(422, 'Status tidak valid.', {
        status: 'Status harus ON_PROCESS atau DONE.',
      });
    }
    const idx = state.orders.findIndex((o) => o.id === id);
    if (idx < 0) throw new ApiError(404, 'Order produksi tidak ditemukan.');
    const order = state.orders[idx];
    if (!ALLOWED_TRANSITIONS[order.status].includes(status)) {
      throw new ApiError(
        422,
        `Transisi status tidak diizinkan: ${order.status} → ${status}. Alur yang berlaku: PENDING → ON_PROCESS → DONE.`,
      );
    }
    const now = sqlDateTime(new Date());
    const updated: ProductionOrder = {
      ...order,
      status,
      started_at: status === 'ON_PROCESS' ? now : order.started_at,
      finished_at: status === 'DONE' ? now : order.finished_at,
      updated_at: now,
    };
    state.orders[idx] = updated;
    saveState(state);
    return { ...updated };
  },
};
