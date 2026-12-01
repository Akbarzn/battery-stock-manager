import type { OrderStatus } from '../lib/api';

type BadgeTone = 'amber' | 'sky' | 'emerald' | 'rose' | 'slate';

const TONES: Record<BadgeTone, string> = {
  amber: 'bg-amber-100 text-amber-800',
  sky: 'bg-sky-100 text-sky-800',
  emerald: 'bg-emerald-100 text-emerald-800',
  rose: 'bg-rose-100 text-rose-800',
  slate: 'bg-slate-200 text-slate-700',
};

export function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const ORDER_STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  PENDING: 'amber',
  ON_PROCESS: 'sky',
  DONE: 'emerald',
};

const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: 'Menunggu',
  ON_PROCESS: 'Diproses',
  DONE: 'Selesai',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={ORDER_STATUS_TONE[status]}>{ORDER_STATUS_LABEL[status]}</Badge>;
}

export function TransactionTypeBadge({ type }: { type: 'in' | 'out' }) {
  return type === 'in' ? (
    <Badge tone="emerald">Masuk</Badge>
  ) : (
    <Badge tone="rose">Keluar</Badge>
  );
}
