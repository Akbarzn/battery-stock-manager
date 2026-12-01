interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: 'amber' | 'sky' | 'emerald' | 'rose';
}

const ACCENTS: Record<NonNullable<StatCardProps['accent']>, string> = {
  amber: 'border-amber-500',
  sky: 'border-sky-500',
  emerald: 'border-emerald-500',
  rose: 'border-rose-500',
};

export default function StatCard({ label, value, sub, accent = 'amber' }: StatCardProps) {
  return (
    <div className={`rounded-xl border-l-4 bg-white p-5 shadow-sm ${ACCENTS[accent]}`}>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-400">{sub}</p> : null}
    </div>
  );
}
