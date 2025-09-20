export default function KpiCard({ title, value }: { title: string; value: number | string }) {
  return (
    <div className="border border-[var(--border)] bg-[var(--card)] rounded-lg p-4">
      <div className="text-neutral-500 text-xs">{title}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}


