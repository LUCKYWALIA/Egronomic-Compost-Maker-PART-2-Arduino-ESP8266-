import { AlertTriangle, CheckCircle2, CircleDot } from 'lucide-react';
import { getNutrientStatus } from '../utils/recommendations';

const statusStyles = {
  Ideal: 'bg-emerald-100 text-emerald-800',
  'Needs Attention': 'bg-amber-100 text-amber-800',
  Critical: 'bg-rose-100 text-rose-800'
};

const icons = {
  Ideal: CheckCircle2,
  'Needs Attention': CircleDot,
  Critical: AlertTriangle
};

const nutrientStyles = {
  N: 'from-mint to-[#fffdf7] border-[#bddfc9]',
  P: 'from-[#f5dfc6] to-[#fffdf7] border-[#e7c69e]',
  K: 'from-skysoft to-[#fffdf7] border-[#c8e0e4]'
};

const barStyles = {
  N: '#2f7d4e',
  P: '#c9823a',
  K: '#2a6f7b'
};

export default function NPKCard({ label, nutrientKey, value, unit = 'mg/kg' }) {
  const status = getNutrientStatus(nutrientKey, value);
  const Icon = icons[status];

  return (
    <div className={`rounded-lg border bg-gradient-to-br p-5 shadow-sm ${nutrientStyles[nutrientKey] || 'border-stone-200 from-white to-white'}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-1 text-xs font-semibold uppercase text-stone-400">{nutrientKey} level</p>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[status]}`}>
          <Icon className="h-3.5 w-3.5" />
          {status}
        </span>
      </div>
      <div className="mt-4 flex items-end gap-2">
        <span className="text-4xl font-bold text-stone-950">{value ?? '--'}</span>
        <span className="pb-1 text-sm text-stone-500">{unit}</span>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(8, value || 0))}%`, backgroundColor: barStyles[nutrientKey] || '#2f7d4e' }} />
      </div>
    </div>
  );
}
