import { Activity, CalendarCheck, Gauge, ListChecks } from 'lucide-react';
import { getSoilHealthPlan } from '../utils/recommendations';

const scoreColor = (score) => {
  if (score >= 85) return 'text-emerald-700';
  if (score >= 70) return 'text-leaf';
  if (score >= 50) return 'text-amber-700';
  return 'text-rose-700';
};

export default function SoilHealthPlan({ reading }) {
  const plan = getSoilHealthPlan(reading);
  const circumference = 2 * Math.PI * 42;
  const progress = circumference - (plan.score / 100) * circumference;

  return (
    <section className="card-surface rounded-lg p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-leaf" />
            <h2 className="text-lg font-semibold text-stone-950">Soil Health Score</h2>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-stone-600">{plan.summary}</p>
        </div>
        <div className="relative flex items-center gap-4 rounded-lg bg-gradient-to-br from-mint via-paper to-[#f5dfc6] px-4 py-3">
          <div className="relative h-24 w-24">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#e4d8c4" strokeWidth="10" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={progress}
                className={scoreColor(plan.score)}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <p className={`text-3xl font-bold ${scoreColor(plan.score)}`}>{plan.score}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Health status</p>
            <p className="text-xl font-bold text-stone-950">{plan.label}</p>
            <p className="mt-1 text-xs text-stone-500">Updates with each reading</p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="soft-panel rounded-lg p-4">
          <div className="flex items-center gap-2">
            <ListChecks className="h-4 w-4 text-leaf" />
            <p className="font-semibold text-stone-900">Recovery Plan</p>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-stone-600">
            {plan.actions.map((action) => (
              <li key={action} className="rounded-md bg-stone-50 px-3 py-2">{action}</li>
            ))}
          </ul>
        </div>

        <div className="soft-panel rounded-lg p-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-leaf" />
            <p className="font-semibold text-stone-900">Timeline</p>
          </div>
          <ol className="mt-3 space-y-2 text-sm text-stone-600">
            {plan.timeline.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-leaf text-xs font-bold text-white">{index + 1}</span>
                <span className="rounded-md bg-stone-50 px-3 py-2">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-md bg-[#f7efe2] px-3 py-2 text-sm text-stone-700">
        <Activity className="h-4 w-4 text-soil" />
        This score updates from the latest sensor reading.
      </div>
    </section>
  );
}
