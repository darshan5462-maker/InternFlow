export function SkeletonCard() {
  return (
    <div className="card p-5 animate-pulse space-y-3">
      <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="h-7 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="h-3 w-32 bg-slate-100 dark:bg-slate-800/70 rounded" />
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="card p-5 animate-pulse space-y-4">
      <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-11 w-full bg-slate-100 dark:bg-slate-800/60 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
