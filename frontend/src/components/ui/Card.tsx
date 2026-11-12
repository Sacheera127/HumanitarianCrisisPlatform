export function Card({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-card bg-surface p-4 shadow-sm ring-1 ring-slate-200">
      {title && <h3 className="mb-1 font-semibold">{title}</h3>}
      <div className="text-sm text-slate-600">{children}</div>
    </div>
  );
}
